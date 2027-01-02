use serde::{Deserialize, Serialize};

use crate::domain::{
    FeDepletionEvidence, IronBearingPhase, MeasurementStatus, PhaseObservation, ScRouteHistory,
    ScRouteType,
};
use crate::route_engine::RouteId;

/// PRD V3.0 §4 & §5 — Global Decision Engine output status.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum GlobalGateStatus {
    InDomain,
    OutOfDomain,
    FeedEligible,
    NotFeed,
    FeedStatusUnknown,
    Bdk,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct GateDecision {
    pub gate_id: String,
    pub name: String,
    pub status: GlobalGateStatus,
    pub reason: String,
    pub source_ref: Option<String>,
    pub blocks_route_recommendations: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RoutePhaseReadiness {
    pub route_id: RouteId,
    pub required_phase: Option<IronBearingPhase>,
    pub observed_status: MeasurementStatus,
    pub note: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct GlobalEvaluationResult {
    pub sample_id: String,
    pub rule_engine_version: String,
    /// Ordered gates executed strictly as G0 → G2 → G1 → G3 per PRD V3.0 §5.3.
    pub g0_route_identification: GateDecision,
    pub g2_domain_restriction: GateDecision,
    pub g1_feed_eligibility: GateDecision,
    pub g3_phase_readiness: Vec<RoutePhaseReadiness>,
    /// True only when G0 is known, G2 is `InDomain`, and G1 is NOT `NotFeed`.
    pub route_recommendations_allowed: bool,
    /// True only when G1 is explicitly `FeedEligible` (not unknown).
    pub final_feed_eligibility_confirmed: bool,
    pub summary_status: GlobalGateStatus,
}

/// Evaluates PRD V3.0 Global Decision Engine gates in mandatory order:
/// **G0 (route identification) → G2 (strict domain restriction) → G1 (feed eligibility) → G3 (phase readiness per route)**.
pub fn evaluate_global_gates(
    sample_id: &str,
    sc_route: Option<&ScRouteHistory>,
    fe_depletion: Option<&FeDepletionEvidence>,
    phase_observations: &[PhaseObservation],
) -> GlobalEvaluationResult {
    // G0 — Route Identification
    let g0 = match sc_route {
        None => GateDecision {
            gate_id: "G0".into(),
            name: "Route Identification".into(),
            status: GlobalGateStatus::Bdk,
            reason: "Upstream Sc extraction route history is missing.".into(),
            source_ref: None,
            blocks_route_recommendations: true,
        },
        Some(h) => match &h.route {
            ScRouteType::Unknown => GateDecision {
                gate_id: "G0".into(),
                name: "Route Identification".into(),
                status: GlobalGateStatus::Bdk,
                reason: "Upstream Sc extraction route is marked unknown.".into(),
                source_ref: Some(h.source_ref.clone()),
                blocks_route_recommendations: true,
            },
            ScRouteType::Ambiguous => GateDecision {
                gate_id: "G0".into(),
                name: "Route Identification".into(),
                status: GlobalGateStatus::Bdk,
                reason: "Upstream Sc extraction route is ambiguous or inconsistent.".into(),
                source_ref: Some(h.source_ref.clone()),
                blocks_route_recommendations: true,
            },
            ScRouteType::SulfationRoastingWaterLeaching | ScRouteType::Other(_) => GateDecision {
                gate_id: "G0".into(),
                name: "Route Identification".into(),
                status: GlobalGateStatus::InDomain,
                reason: "Upstream Sc extraction route is identified and traceable; proceed to G2."
                    .into(),
                source_ref: Some(h.source_ref.clone()),
                blocks_route_recommendations: false,
            },
        },
    };

    // G2 — Strict Domain Restriction (sulfation–roasting–water leaching ONLY)
    let g2 = if g0.blocks_route_recommendations {
        GateDecision {
            gate_id: "G2".into(),
            name: "Strict Domain Restriction".into(),
            status: GlobalGateStatus::Bdk,
            reason: "Cannot verify domain restriction because G0 route identification is BDK."
                .into(),
            source_ref: None,
            blocks_route_recommendations: true,
        }
    } else if let Some(h) = sc_route {
        match &h.route {
            ScRouteType::SulfationRoastingWaterLeaching if h.verified => GateDecision {
                gate_id: "G2".into(),
                name: "Strict Domain Restriction".into(),
                status: GlobalGateStatus::InDomain,
                reason: "Verified sulfation–roasting–water leaching residue (IN DOMAIN).".into(),
                source_ref: Some(h.source_ref.clone()),
                blocks_route_recommendations: false,
            },
            ScRouteType::SulfationRoastingWaterLeaching => GateDecision {
                gate_id: "G2".into(),
                name: "Strict Domain Restriction".into(),
                status: GlobalGateStatus::Bdk,
                reason: "Route listed as sulfation–roasting–water leaching, but not yet verified."
                    .into(),
                source_ref: Some(h.source_ref.clone()),
                blocks_route_recommendations: true,
            },
            ScRouteType::Other(name) => GateDecision {
                gate_id: "G2".into(),
                name: "Strict Domain Restriction".into(),
                status: GlobalGateStatus::OutOfDomain,
                reason: format!(
                    "Upstream route `{name}` is outside the study domain (sulfation–roasting–water leaching only); halt J1-L..J5 recommendations."
                ),
                source_ref: Some(h.source_ref.clone()),
                blocks_route_recommendations: true,
            },
            _ => GateDecision {
                gate_id: "G2".into(),
                name: "Strict Domain Restriction".into(),
                status: GlobalGateStatus::Bdk,
                reason: "Route cannot be verified against study domain.".into(),
                source_ref: Some(h.source_ref.clone()),
                blocks_route_recommendations: true,
            },
        }
    } else {
        GateDecision {
            gate_id: "G2".into(),
            name: "Strict Domain Restriction".into(),
            status: GlobalGateStatus::Bdk,
            reason: "Missing route history for domain check.".into(),
            source_ref: None,
            blocks_route_recommendations: true,
        }
    };

    // G1 — Fe Depletion / Feed Eligibility
    let g1 = match fe_depletion {
        Some(FeDepletionEvidence::ConfirmedDepleted {
            criterion_ref,
            source_ref,
            ..
        }) => GateDecision {
            gate_id: "G1".into(),
            name: "Fe Depletion / Feed Eligibility".into(),
            status: GlobalGateStatus::NotFeed,
            reason: format!(
                "Fe depletion confirmed by validated criterion `{criterion_ref}`; halt route recommendations."
            ),
            source_ref: Some(source_ref.clone()),
            blocks_route_recommendations: true,
        },
        Some(FeDepletionEvidence::FeAvailable { source_ref, .. }) => GateDecision {
            gate_id: "G1".into(),
            name: "Fe Depletion / Feed Eligibility".into(),
            status: GlobalGateStatus::FeedEligible,
            reason: "Fe availability supported by relevant evidence (FEED ELIGIBLE).".into(),
            source_ref: Some(source_ref.clone()),
            blocks_route_recommendations: false,
        },
        Some(FeDepletionEvidence::InsufficientData) | None => GateDecision {
            gate_id: "G1".into(),
            name: "Fe Depletion / Feed Eligibility".into(),
            status: GlobalGateStatus::FeedStatusUnknown,
            reason: "Insufficient evidence to confirm Fe depletion or feed eligibility (exploratory screening only)."
                .into(),
            source_ref: None,
            blocks_route_recommendations: false,
        },
    };

    // G3 — Phase Characterization per pathway (never a single global kill-switch)
    let find_phase = |phase: IronBearingPhase| -> MeasurementStatus {
        phase_observations
            .iter()
            .find(|obs| obs.phase == phase)
            .map(|obs| obs.status)
            .unwrap_or(MeasurementStatus::NotAnalyzed)
    };

    let g3_phase_readiness = vec![
        RoutePhaseReadiness {
            route_id: RouteId::J1L,
            required_phase: Some(IronBearingPhase::Magnetite),
            observed_status: find_phase(IronBearingPhase::Magnetite),
            note: "J1-L requires magnetite observation; missing magnetite data yields BDK only for J1-L.".into(),
        },
        RoutePhaseReadiness {
            route_id: RouteId::J1H,
            required_phase: Some(IronBearingPhase::Hematite),
            observed_status: find_phase(IronBearingPhase::Hematite),
            note: "J1-H requires explicit magnetic separation evidence; hematite detection alone is insufficient.".into(),
        },
        RoutePhaseReadiness {
            route_id: RouteId::J2,
            required_phase: Some(IronBearingPhase::Hematite),
            observed_status: find_phase(IronBearingPhase::Hematite),
            note: "J2 targets magnetite (Fe3O4) via low-temperature H2 reduction.".into(),
        },
        RoutePhaseReadiness {
            route_id: RouteId::J3,
            required_phase: Some(IronBearingPhase::Hematite),
            observed_status: find_phase(IronBearingPhase::Hematite),
            note: "J3 targets metallic Fe via higher-temperature H2 reduction.".into(),
        },
        RoutePhaseReadiness {
            route_id: RouteId::J4,
            required_phase: Some(IronBearingPhase::Hematite),
            observed_status: find_phase(IronBearingPhase::Hematite),
            note: "J4 targets metallic Fe via carbothermal reduction.".into(),
        },
        RoutePhaseReadiness {
            route_id: RouteId::J5,
            required_phase: Some(IronBearingPhase::Goethite),
            observed_status: find_phase(IronBearingPhase::Goethite),
            note: "J5 requires goethite observation; missing goethite data yields BDK only for J5.".into(),
        },
    ];

    let route_recommendations_allowed = !g0.blocks_route_recommendations
        && !g2.blocks_route_recommendations
        && !g1.blocks_route_recommendations;
    let final_feed_eligibility_confirmed = matches!(g1.status, GlobalGateStatus::FeedEligible);

    let summary_status = if g0.status == GlobalGateStatus::Bdk {
        GlobalGateStatus::Bdk
    } else if g2.status == GlobalGateStatus::OutOfDomain {
        GlobalGateStatus::OutOfDomain
    } else if g2.status == GlobalGateStatus::Bdk {
        GlobalGateStatus::Bdk
    } else if g1.status == GlobalGateStatus::NotFeed {
        GlobalGateStatus::NotFeed
    } else if !final_feed_eligibility_confirmed {
        GlobalGateStatus::FeedStatusUnknown
    } else {
        GlobalGateStatus::FeedEligible
    };

    GlobalEvaluationResult {
        sample_id: sample_id.into(),
        rule_engine_version: "3.0.0-prd".into(),
        g0_route_identification: g0,
        g2_domain_restriction: g2,
        g1_feed_eligibility: g1,
        g3_phase_readiness,
        route_recommendations_allowed,
        final_feed_eligibility_confirmed,
        summary_status,
    }
}
