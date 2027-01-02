use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

use crate::domain::{
    CriterionRule, EvidenceRecord, LiberationObservation, LiteratureRegistry,
    MaterialCharacterizationInput, ScientificCoreError, Unit, VerificationStatus,
};

/// Six Fe-recovery pathways evaluated independently by Engine 2 (J1-L, J1-H, J2–J5).
///
/// ARCHITECTURAL GUARANTEE: This module NEVER imports or calls
/// `classification_engine`. Route suitability is evaluated directly from
/// raw validated `MaterialCharacterizationInput` and verified/literature rules.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RouteId {
    /// Low-intensity magnetic separation
    J1L,
    /// High-intensity magnetic separation
    J1H,
    /// Low-temperature H2 Reduction + Wet Magnetic Separation
    J2,
    /// High-temperature H2 Reduction
    J3,
    /// Carbothermal Reduction + Sodium Salt
    J4,
    /// Hydrochemical Conversion of Goethite to Magnetite
    J5,
}

impl RouteId {
    pub fn display_name(self) -> &'static str {
        match self {
            RouteId::J1L => "J1-L — Low-intensity Magnetic Separation",
            RouteId::J1H => "J1-H — High-intensity Magnetic Separation",
            RouteId::J2 => "J2 — Low-temperature H₂ Reduction + Wet Magnetic Separation",
            RouteId::J3 => "J3 — High-temperature H₂ Reduction",
            RouteId::J4 => "J4 — Carbothermal Reduction + Sodium Salt",
            RouteId::J5 => "J5 — Hydrochemical Conversion of Goethite to Magnetite",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RouteStatus {
    /// Meets initial screening criteria and should be prioritized for testing.
    Candidate,
    /// Technical basis exists, but one or more conditions remain to be verified.
    Conditional,
    /// Mandatory pathway criteria are not met.
    NotEligible,
    /// Insufficient data or evidence prevents a determination.
    Bdk,
    /// The material/route is outside the research domain.
    OutOfDomain,
    /// Fe depletion is confirmed by validated criteria.
    NotFeed,
    /// All route criteria satisfied (still NOT a guarantee of industrial recovery).
    TestPriority,
    /// One or more criteria indeterminate, missing data, or route capped by literature limits.
    ConditionalTest,
    /// At least one mandatory route criterion failed.
    NotRecommended,
    /// Insufficient input or unverified governing rules prevent evaluation.
    CannotEvaluate,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ConfidenceLevel {
    High,
    Moderate,
    Low,
    InsufficientEvidence,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RouteRuleSet {
    pub version: String,
    pub fe_min_wt_pct: CriterionRule<f64>,
    pub fe_max_wt_pct: CriterionRule<f64>,
    pub j1l_magnetite_rule: CriterionRule<String>,
    pub j1h_magnetite_rule: CriterionRule<String>,
    pub j2_low_temp_h2_rule: CriterionRule<String>,
    pub j3_high_temp_h2_rule: CriterionRule<String>,
    pub j4_carbothermal_rule: CriterionRule<String>,
    pub j5_hydrochemical_rule: CriterionRule<String>,
    /// Explicitly documents that NaOH > 20 wt% penalizes J2 recovery (69% vs 83% at 20 wt%).
    pub j2_naoh_limit_wt_pct: CriterionRule<f64>,
    /// Explicitly flags that industrial energy balance / cost rules are missing.
    pub energy_balance_rule: CriterionRule<f64>,
}

impl RouteRuleSet {
    /// Literature-backed rule definitions transcribed from Table 2 of
    /// *MetalFest ITB 2027 — RESIDU-FE SELECT*.
    pub fn project_literature_defaults() -> Self {
        Self {
            version: "2.0.0-lit-draft".into(),
            fe_min_wt_pct: CriterionRule {
                id: "RTE-FE-MIN".into(),
                name: "Fe total window lower bound".into(),
                value: Some(19.8),
                unit: Some(Unit::WtPercentFe),
                source_ids: vec!["ref-13".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::LiteratureBacked,
                sample_condition: "14 red mud review samples".into(),
                notes: "Composite literature window; requires post-Sc-recovery calibration.".into(),
            },
            fe_max_wt_pct: CriterionRule {
                id: "RTE-FE-MAX".into(),
                name: "Fe total window upper bound".into(),
                value: Some(48.2),
                unit: Some(Unit::WtPercentFe),
                source_ids: vec!["ref-09".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::LiteratureBacked,
                sample_condition: "High-iron red mud feed TFe 48.23 wt%".into(),
                notes: "Upper literature window bound.".into(),
            },
            j1l_magnetite_rule: CriterionRule {
                id: "RTE-J1L-MAG".into(),
                name: "Magnetite detected by XRD".into(),
                value: Some("magnetite_present".into()),
                unit: None,
                source_ids: vec!["ref-13".into(), "ref-06".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::LiteratureBacked,
                sample_condition: "Without magnetic phase direct separation is inefficient; pre-conc Fe2O3 52→70 wt%, recovery ≈80%".into(),
                notes: "Low-intensity magnetic separation requires explicit magnetite evidence.".into(),
            },
            j1h_magnetite_rule: CriterionRule {
                id: "RTE-J1H-MAG".into(),
                name: "High-intensity target phase and separation mechanism verified".into(),
                value: Some("target_phase_and_mechanism_verified".into()),
                unit: None,
                source_ids: vec!["ref-13".into(), "ref-06".into()],
                version: "3.0.0".into(),
                verification_status: VerificationStatus::NeedsSource,
                sample_condition: "Phase and high-intensity magnetic separation evidence not assumed from J1-L.".into(),
                notes: "Hematite detection alone does not establish high-intensity magnetic separation performance.".into(),
            },
            j2_low_temp_h2_rule: CriterionRule {
                id: "RTE-J2-H2LT".into(),
                name: "Oxide/oxyhydroxide + Fe in window (450–600 °C, NaOH ≤20 wt%, 5 vol% H2)".into(),
                value: Some("oxide_and_fe_window".into()),
                unit: Some(Unit::Celsius),
                source_ids: vec!["ref-05".into(), "ref-06".into(), "ref-07".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::LiteratureBacked,
                sample_condition: "450–600 °C; NaOH ≤20 wt%; 5 vol% H2; magnetic fraction grade ≈41%".into(),
                notes: "NaOH 25 wt% lowers Fe recovery (69% vs 83% at 20 wt%).".into(),
            },
            j3_high_temp_h2_rule: CriterionRule {
                id: "RTE-J3-H2HT".into(),
                name: "J2 criteria + Fe liberation confirmed (600–900 °C, 107 g H2/kg)".into(),
                value: Some("j2_plus_liberation_confirmed".into()),
                unit: Some(Unit::Celsius),
                source_ids: vec!["ref-08".into(), "ref-14".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::NeedsVerification,
                sample_condition: "600–900 °C; 107 g H2/kg; metallization 97% (900 °C, 120 min) does not guarantee separability".into(),
                notes: "Capped at conditional_test per literature limitation on intergrown Fe.".into(),
            },
            j4_carbothermal_rule: CriterionRule {
                id: "RTE-J4-CARB".into(),
                name: "Oxide/oxyhydroxide + Fe in window (1050 °C, 6–8% Na salt, P90 ≤74 µm)".into(),
                value: Some("oxide_and_fe_window".into()),
                unit: Some(Unit::Celsius),
                source_ids: vec!["ref-12".into(), "ref-09".into(), "ref-10".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::LiteratureBacked,
                sample_condition: "1050 °C; 6–8% Na salt; 0.08–0.1 T; Fe 90% on TFe 48.23% feed".into(),
                notes: "Without Na salt Fe remains trapped in matrix.".into(),
            },
            j5_hydrochemical_rule: CriterionRule {
                id: "RTE-J5-HYDC".into(),
                name: "Goethite detected by XRD (120 °C, 360 g/L Na2O, Fe2+:Fe2O3 = 1:1)".into(),
                value: Some("goethite_present".into()),
                unit: Some(Unit::Celsius),
                source_ids: vec!["ref-11".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::Uncalibrated,
                sample_condition: "Residue 58.31% Fe from 41.70% Fe feed; hematite-rich residue converts incompletely; Na2O residue 1.45%".into(),
                notes: "Numeric goethite fraction cutoff is explicitly uncalibrated in project literature.".into(),
            },
            j2_naoh_limit_wt_pct: CriterionRule {
                id: "RTE-J2-NAOH".into(),
                name: "NaOH addition upper reference".into(),
                value: Some(20.0),
                unit: Some(Unit::PercentWeight),
                source_ids: vec!["ref-07".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::LiteratureBacked,
                sample_condition: "NaOH 25 wt% decreased Fe recovery vs 20 wt%".into(),
                notes: "Flagged as process risk when exceeded.".into(),
            },
            energy_balance_rule: CriterionRule {
                id: "RTE-ENERGY-BAL".into(),
                name: "Energy balance & techno-economic cutoff".into(),
                value: None,
                unit: None,
                source_ids: vec![],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::NeedsSource,
                sample_condition: "All pathways".into(),
                notes: "Source paper explicitly notes energy balance has not yet been calculated.".into(),
            },
        }
    }

    pub fn has_unverified_or_uncalibrated(&self) -> bool {
        [
            self.fe_min_wt_pct.verification_status,
            self.fe_max_wt_pct.verification_status,
            self.j1l_magnetite_rule.verification_status,
            self.j1h_magnetite_rule.verification_status,
            self.j2_low_temp_h2_rule.verification_status,
            self.j3_high_temp_h2_rule.verification_status,
            self.j4_carbothermal_rule.verification_status,
            self.j5_hydrochemical_rule.verification_status,
            self.j2_naoh_limit_wt_pct.verification_status,
            self.energy_balance_rule.verification_status,
        ]
        .into_iter()
        .any(|s| s.blocks_final_recommendation())
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RouteAssessment {
    pub route_id: RouteId,
    pub route_name: String,
    pub status: RouteStatus,
    pub confidence: ConfidenceLevel,
    pub reasons: Vec<String>,
    pub satisfied_criteria: Vec<String>,
    pub unsatisfied_criteria: Vec<String>,
    pub missing_data: Vec<String>,
    pub process_risks: Vec<String>,
    pub supporting_study_count: usize,
    pub evidence: Vec<EvidenceRecord>,
    pub verification_status: VerificationStatus,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RouteEvaluationResult {
    pub sample_id: String,
    pub engine: String,
    pub rule_set_version: String,
    pub assessments: Vec<RouteAssessment>,
    /// Strictly `None` whenever governing rules are not fully calibrated/verified.
    pub final_recommended_route: Option<RouteId>,
    pub final_recommendation_blocked_reason: Option<String>,
    pub uncalibrated_criteria: Vec<String>,
    pub disclaimer: String,
}

/// Pure function for **Engine 2 (Recovery Route Evaluation Engine)**.
///
/// Architectural guarantees:
/// - Receives ONLY raw validated `MaterialCharacterizationInput`, never `MaterialClass`.
/// - Never imports or calls `classification_engine`.
/// - Never emits a `final_recommended_route` while any governing criterion is
///   `Uncalibrated`, `NeedsSource`, `NeedsVerification`, or `LiteratureBacked`.
pub fn evaluate_recovery_routes(
    input: &MaterialCharacterizationInput,
    rules: &RouteRuleSet,
    registry: &LiteratureRegistry,
) -> Result<RouteEvaluationResult, ScientificCoreError> {
    input.validate()?;

    let fe_min = rules
        .fe_min_wt_pct
        .value
        .ok_or_else(|| ScientificCoreError::InvalidRuleSet {
            rule_id: rules.fe_min_wt_pct.id.clone(),
            reason: "fe_min_wt_pct required".into(),
        })?;
    let fe_max = rules
        .fe_max_wt_pct
        .value
        .ok_or_else(|| ScientificCoreError::InvalidRuleSet {
            rule_id: rules.fe_max_wt_pct.id.clone(),
            reason: "fe_max_wt_pct required".into(),
        })?;

    let has_fe = input.total_fe_xrf.is_some();
    let has_xrd = input
        .fe_bearing_phases_xrd
        .as_ref()
        .is_some_and(|xrd| !xrd.value.is_empty());
    let fe_in_window = input
        .total_fe_xrf
        .as_ref()
        .is_some_and(|fe| fe.value >= fe_min && fe.value <= fe_max);
    let has_oxide = input.has_oxide_or_oxyhydroxide();
    let has_magnetite = input.has_magnetite();
    let has_goethite = input.has_goethite();
    let lib_obs = input
        .fe_liberation
        .as_ref()
        .map(|m| m.value)
        .unwrap_or(LiberationObservation::NotMeasured);

    let assessments = vec![
        eval_j1l(has_xrd, has_magnetite, rules, registry),
        eval_j1h(input, has_xrd, rules, registry),
        eval_j2(
            input,
            has_fe,
            has_xrd,
            fe_in_window,
            has_oxide,
            fe_min,
            fe_max,
            rules,
            registry,
        ),
        eval_j3(
            has_fe,
            has_xrd,
            fe_in_window,
            has_oxide,
            lib_obs,
            fe_min,
            fe_max,
            rules,
            registry,
        ),
        eval_j4(
            input,
            has_fe,
            has_xrd,
            fe_in_window,
            has_oxide,
            fe_min,
            fe_max,
            rules,
            registry,
        ),
        eval_j5(has_xrd, has_goethite, rules, registry),
    ];

    let mut uncalibrated = Vec::new();
    for (id, status) in [
        (
            &rules.fe_min_wt_pct.id,
            rules.fe_min_wt_pct.verification_status,
        ),
        (
            &rules.fe_max_wt_pct.id,
            rules.fe_max_wt_pct.verification_status,
        ),
        (
            &rules.j1l_magnetite_rule.id,
            rules.j1l_magnetite_rule.verification_status,
        ),
        (
            &rules.j1h_magnetite_rule.id,
            rules.j1h_magnetite_rule.verification_status,
        ),
        (
            &rules.j2_low_temp_h2_rule.id,
            rules.j2_low_temp_h2_rule.verification_status,
        ),
        (
            &rules.j3_high_temp_h2_rule.id,
            rules.j3_high_temp_h2_rule.verification_status,
        ),
        (
            &rules.j4_carbothermal_rule.id,
            rules.j4_carbothermal_rule.verification_status,
        ),
        (
            &rules.j5_hydrochemical_rule.id,
            rules.j5_hydrochemical_rule.verification_status,
        ),
        (
            &rules.j2_naoh_limit_wt_pct.id,
            rules.j2_naoh_limit_wt_pct.verification_status,
        ),
        (
            &rules.energy_balance_rule.id,
            rules.energy_balance_rule.verification_status,
        ),
    ] {
        if status.blocks_final_recommendation() {
            uncalibrated.push(format!("{id} ({status:?})"));
        }
    }

    let blocked_reason = if rules.has_unverified_or_uncalibrated() {
        Some(
            "Final best-route recommendation is blocked because one or more governing criteria are uncalibrated, literature-only, need verification, or need primary sources.".into(),
        )
    } else {
        None
    };

    // Per engineering safety rule: NEVER conclude a best route when rules are uncalibrated.
    let final_recommended_route = None;

    Ok(RouteEvaluationResult {
        sample_id: input.sample_id.clone(),
        engine: "recovery_route_evaluation_engine".into(),
        rule_set_version: rules.version.clone(),
        assessments,
        final_recommended_route,
        final_recommendation_blocked_reason: blocked_reason,
        uncalibrated_criteria: uncalibrated,
        disclaimer: "Software evaluation supports laboratory test prioritization only; it does not replace experimental validation or techno-economic/energy balance studies.".into(),
    })
}

fn eval_j1l(
    has_xrd: bool,
    has_magnetite: bool,
    rules: &RouteRuleSet,
    registry: &LiteratureRegistry,
) -> RouteAssessment {
    let mut satisfied = Vec::new();
    let mut unsatisfied = Vec::new();
    let mut missing = Vec::new();
    let mut reasons = Vec::new();

    let status = if !has_xrd {
        missing.push("fe_bearing_phases_xrd".into());
        reasons.push("XRD phase list missing; magnetite presence cannot be evaluated.".into());
        RouteStatus::Bdk
    } else if has_magnetite {
        satisfied.push("Magnetite detected by XRD".into());
        reasons.push(
            "Magnetite is present, supporting low-intensity magnetic separation testing.".into(),
        );
        RouteStatus::Candidate
    } else {
        unsatisfied.push("Magnetite detected by XRD".into());
        reasons.push("No magnetite detected by XRD; direct magnetic separation is inefficient per literature.".into());
        RouteStatus::NotEligible
    };

    let evidence = build_evidence(&rules.j1l_magnetite_rule, registry);
    let confidence = if !has_xrd {
        ConfidenceLevel::InsufficientEvidence
    } else if rules.j1l_magnetite_rule.verification_status == VerificationStatus::Verified {
        ConfidenceLevel::High
    } else {
        ConfidenceLevel::Moderate
    };

    RouteAssessment {
        route_id: RouteId::J1L,
        route_name: RouteId::J1L.display_name().into(),
        status,
        confidence,
        reasons,
        satisfied_criteria: satisfied,
        unsatisfied_criteria: unsatisfied,
        missing_data: missing,
        process_risks: vec!["Pre-concentration grade and recovery depend strongly on liberation; not measured by XRD alone.".into()],
        supporting_study_count: rules.j1l_magnetite_rule.source_ids.len(),
        evidence,
        verification_status: rules.j1l_magnetite_rule.verification_status,
    }
}

fn eval_j1h(
    _input: &MaterialCharacterizationInput,
    has_xrd: bool,
    rules: &RouteRuleSet,
    registry: &LiteratureRegistry,
) -> RouteAssessment {
    let mut missing = Vec::new();
    let mut reasons = Vec::new();

    let status = if !has_xrd {
        missing.push("fe_bearing_phases_xrd".into());
        missing.push("high_intensity_magnetic_mechanism".into());
        reasons.push(
            "Phase data and high-intensity separation mechanism are insufficient for J1-H screening."
                .into(),
        );
        RouteStatus::Bdk
    } else {
        missing.push("high_intensity_magnetic_mechanism".into());
        reasons.push(
            "J1-H requires explicit target-phase and high-intensity separation evidence; hematite detection alone is not sufficient."
                .into(),
        );
        RouteStatus::Conditional
    };

    let evidence = build_evidence(&rules.j1h_magnetite_rule, registry);

    RouteAssessment {
        route_id: RouteId::J1H,
        route_name: RouteId::J1H.display_name().into(),
        status,
        confidence: ConfidenceLevel::InsufficientEvidence,
        reasons,
        satisfied_criteria: Vec::new(),
        unsatisfied_criteria: Vec::new(),
        missing_data: missing,
        process_risks: vec![
            "Hematite detection does not prove high-intensity magnetic separation performance."
                .into(),
            "Equipment intensity, liberation, and separation mechanism remain unverified.".into(),
        ],
        supporting_study_count: rules.j1h_magnetite_rule.source_ids.len(),
        evidence,
        verification_status: rules.j1h_magnetite_rule.verification_status,
    }
}

#[allow(clippy::too_many_arguments)]
fn eval_j2(
    input: &MaterialCharacterizationInput,
    has_fe: bool,
    has_xrd: bool,
    fe_in_window: bool,
    has_oxide: bool,
    fe_min: f64,
    fe_max: f64,
    rules: &RouteRuleSet,
    registry: &LiteratureRegistry,
) -> RouteAssessment {
    let mut satisfied = Vec::new();
    let mut unsatisfied = Vec::new();
    let mut missing = Vec::new();
    let mut reasons = Vec::new();
    let mut risks = vec![
        "NaOH additions above 20 wt% lower Fe recovery and increase Na burden in tailings.".into(),
    ];

    if let Some(naoh) = input
        .processing_history
        .as_ref()
        .and_then(|h| h.naoh_wt_pct.as_ref())
        && let Some(limit) = rules.j2_naoh_limit_wt_pct.value
        && naoh.value > limit
    {
        risks.push(format!(
            "Reported NaOH ({:.1} wt%) exceeds literature reference ({limit:.1} wt%).",
            naoh.value
        ));
    }

    if !has_fe {
        missing.push("total_fe_xrf".into());
    } else if fe_in_window {
        satisfied.push(format!("Total Fe within {fe_min:.1}–{fe_max:.1} wt%"));
    } else {
        unsatisfied.push(format!("Total Fe outside {fe_min:.1}–{fe_max:.1} wt%"));
    }

    if !has_xrd {
        missing.push("fe_bearing_phases_xrd".into());
    } else if has_oxide {
        satisfied.push("Oxide or oxyhydroxide Fe phase present".into());
    } else {
        unsatisfied.push("No oxide or oxyhydroxide Fe phase detected".into());
    }

    let status = if !unsatisfied.is_empty() {
        reasons.push("One or more J2 literature suitability requirements were not met.".into());
        RouteStatus::NotRecommended
    } else if !missing.is_empty() {
        reasons.push("Missing required XRF/XRD input prevents J2 evaluation.".into());
        RouteStatus::CannotEvaluate
    } else {
        reasons.push(
            "Oxide/oxyhydroxide phase present and Fe total lies within literature window.".into(),
        );
        RouteStatus::TestPriority
    };

    RouteAssessment {
        route_id: RouteId::J2,
        route_name: RouteId::J2.display_name().into(),
        status,
        confidence: if !missing.is_empty() {
            ConfidenceLevel::InsufficientEvidence
        } else {
            ConfidenceLevel::Moderate
        },
        reasons,
        satisfied_criteria: satisfied,
        unsatisfied_criteria: unsatisfied,
        missing_data: missing,
        process_risks: risks,
        supporting_study_count: rules.j2_low_temp_h2_rule.source_ids.len(),
        evidence: build_evidence(&rules.j2_low_temp_h2_rule, registry),
        verification_status: rules.j2_low_temp_h2_rule.verification_status,
    }
}

#[allow(clippy::too_many_arguments)]
fn eval_j3(
    has_fe: bool,
    has_xrd: bool,
    fe_in_window: bool,
    has_oxide: bool,
    lib_obs: LiberationObservation,
    fe_min: f64,
    fe_max: f64,
    rules: &RouteRuleSet,
    registry: &LiteratureRegistry,
) -> RouteAssessment {
    let mut satisfied = Vec::new();
    let mut unsatisfied = Vec::new();
    let mut missing = Vec::new();
    let mut reasons = Vec::new();

    if !has_fe {
        missing.push("total_fe_xrf".into());
    } else if fe_in_window {
        satisfied.push(format!("Total Fe within {fe_min:.1}–{fe_max:.1} wt%"));
    } else {
        unsatisfied.push(format!("Total Fe outside {fe_min:.1}–{fe_max:.1} wt%"));
    }

    if !has_xrd {
        missing.push("fe_bearing_phases_xrd".into());
    } else if has_oxide {
        satisfied.push("Oxide or oxyhydroxide Fe phase present".into());
    } else {
        unsatisfied.push("No oxide or oxyhydroxide Fe phase detected".into());
    }

    match lib_obs {
        LiberationObservation::LiberatedConfirmed => {
            satisfied.push("Qualitative Fe liberation confirmed".into());
        }
        LiberationObservation::NotMeasured => {
            missing.push("fe_liberation".into());
        }
        LiberationObservation::PartiallyIntergrown | LiberationObservation::DominantAssociation => {
            unsatisfied
                .push("Fe liberation not confirmed (intergrowth/association reported)".into());
        }
    }

    // Per literature Table 2 & §D: high metallization (97%) does NOT equal physical separability,
    // so J3 is capped at ConditionalTest while rule verification status is not `Verified`.
    let status = if !unsatisfied.is_empty() {
        reasons.push(
            "J3 prerequisites failed (base J2 window/phase or Fe liberation unsatisfied).".into(),
        );
        RouteStatus::NotRecommended
    } else if !missing.is_empty() {
        reasons.push("Missing data (e.g., Fe liberation) prevents full J3 screening; held as conditional test.".into());
        if !has_fe || !has_xrd {
            RouteStatus::CannotEvaluate
        } else {
            RouteStatus::ConditionalTest
        }
    } else if rules
        .j3_high_temp_h2_rule
        .verification_status
        .blocks_final_recommendation()
    {
        reasons.push(
            "J3 prerequisites met, but literature caps J3 at conditional_test because metallization does not guarantee magnetic separability.".into(),
        );
        RouteStatus::ConditionalTest
    } else {
        RouteStatus::TestPriority
    };

    RouteAssessment {
        route_id: RouteId::J3,
        route_name: RouteId::J3.display_name().into(),
        status,
        confidence: if !has_fe || !has_xrd {
            ConfidenceLevel::InsufficientEvidence
        } else {
            ConfidenceLevel::Low
        },
        reasons,
        satisfied_criteria: satisfied,
        unsatisfied_criteria: unsatisfied,
        missing_data: missing,
        process_risks: vec![
            "High-temperature H2 requires strict explosion/safety controls.".into(),
            "High metallization (97%) does not equate to physical separability when Fe is intergrown.".into(),
        ],
        supporting_study_count: rules.j3_high_temp_h2_rule.source_ids.len(),
        evidence: build_evidence(&rules.j3_high_temp_h2_rule, registry),
        verification_status: rules.j3_high_temp_h2_rule.verification_status,
    }
}

#[allow(clippy::too_many_arguments)]
fn eval_j4(
    input: &MaterialCharacterizationInput,
    has_fe: bool,
    has_xrd: bool,
    fe_in_window: bool,
    has_oxide: bool,
    fe_min: f64,
    fe_max: f64,
    rules: &RouteRuleSet,
    registry: &LiteratureRegistry,
) -> RouteAssessment {
    let mut satisfied = Vec::new();
    let mut unsatisfied = Vec::new();
    let mut missing = Vec::new();
    let mut reasons = Vec::new();
    let mut risks =
        vec!["Sodium salt addition introduces Na waste load; omission traps Fe in matrix.".into()];

    if !has_fe {
        missing.push("total_fe_xrf".into());
    } else if fe_in_window {
        satisfied.push(format!("Total Fe within {fe_min:.1}–{fe_max:.1} wt%"));
    } else {
        unsatisfied.push(format!("Total Fe outside {fe_min:.1}–{fe_max:.1} wt%"));
    }

    if !has_xrd {
        missing.push("fe_bearing_phases_xrd".into());
    } else if has_oxide {
        satisfied.push("Oxide or oxyhydroxide Fe phase present".into());
    } else {
        unsatisfied.push("No oxide or oxyhydroxide Fe phase detected".into());
    }

    if let Some(p90) = &input.p90_um {
        risks.push(format!(
            "Reported P90 ({:.1} µm): verify against carbothermal feed size reference (Rao 2013 / Zhu 2012) before magnetic separation.",
            p90.value
        ));
    } else {
        missing.push("p90_um".into());
        risks.push("P90 missing; verify feed size condition prior to magnetic separation.".into());
    }

    let status = if !unsatisfied.is_empty() {
        reasons.push("J4 phase or Fe window prerequisites not satisfied.".into());
        RouteStatus::NotRecommended
    } else if !has_fe || !has_xrd {
        reasons.push("Missing required XRF/XRD inputs prevents J4 evaluation.".into());
        RouteStatus::CannotEvaluate
    } else {
        reasons
            .push("Oxide/oxyhydroxide phase present and Fe total within literature window.".into());
        RouteStatus::TestPriority
    };

    RouteAssessment {
        route_id: RouteId::J4,
        route_name: RouteId::J4.display_name().into(),
        status,
        confidence: if !has_fe || !has_xrd {
            ConfidenceLevel::InsufficientEvidence
        } else {
            ConfidenceLevel::Moderate
        },
        reasons,
        satisfied_criteria: satisfied,
        unsatisfied_criteria: unsatisfied,
        missing_data: missing,
        process_risks: risks,
        supporting_study_count: rules.j4_carbothermal_rule.source_ids.len(),
        evidence: build_evidence(&rules.j4_carbothermal_rule, registry),
        verification_status: rules.j4_carbothermal_rule.verification_status,
    }
}

fn eval_j5(
    has_xrd: bool,
    has_goethite: bool,
    rules: &RouteRuleSet,
    registry: &LiteratureRegistry,
) -> RouteAssessment {
    let mut satisfied = Vec::new();
    let mut unsatisfied = Vec::new();
    let mut missing = Vec::new();
    let mut reasons = Vec::new();

    let status = if !has_xrd {
        missing.push("fe_bearing_phases_xrd".into());
        reasons.push("XRD phase list missing; goethite presence cannot be assessed.".into());
        RouteStatus::CannotEvaluate
    } else if !has_goethite {
        unsatisfied.push("Goethite detected by XRD".into());
        reasons.push(
            "No goethite detected by XRD; hematite-rich feeds convert incompletely via J5.".into(),
        );
        RouteStatus::NotRecommended
    } else {
        satisfied.push("Goethite detected by XRD".into());
        // Rule is explicitly Uncalibrated because goethite numeric fraction cutoff is absent!
        if rules
            .j5_hydrochemical_rule
            .verification_status
            .blocks_final_recommendation()
        {
            reasons.push(
                "Goethite present, but minimum quantitative goethite fraction is uncalibrated; held as conditional_test.".into(),
            );
            RouteStatus::ConditionalTest
        } else {
            reasons.push("Goethite present and conversion criterion verified.".into());
            RouteStatus::TestPriority
        }
    };

    RouteAssessment {
        route_id: RouteId::J5,
        route_name: RouteId::J5.display_name().into(),
        status,
        confidence: if !has_xrd {
            ConfidenceLevel::InsufficientEvidence
        } else {
            ConfidenceLevel::Low
        },
        reasons,
        satisfied_criteria: satisfied,
        unsatisfied_criteria: unsatisfied,
        missing_data: missing,
        process_risks: vec![
            "High alkalinity condition (360 g/L Na2O at 120 °C); residual Na2O reported at 1.45%."
                .into(),
            "Quantitative goethite fraction cutoff is uncalibrated.".into(),
        ],
        supporting_study_count: rules.j5_hydrochemical_rule.source_ids.len(),
        evidence: build_evidence(&rules.j5_hydrochemical_rule, registry),
        verification_status: rules.j5_hydrochemical_rule.verification_status,
    }
}

fn build_evidence(
    rule: &CriterionRule<String>,
    registry: &LiteratureRegistry,
) -> Vec<EvidenceRecord> {
    let mut unique = BTreeSet::new();
    rule.source_ids
        .iter()
        .filter(|id| unique.insert((*id).clone()))
        .map(|src_id| EvidenceRecord {
            id: format!("{}-{}", rule.id, src_id),
            source_id: src_id.clone(),
            doi: registry.find_doi(src_id),
            statement: rule.name.clone(),
            condition: rule.sample_condition.clone(),
            verification_status: rule.verification_status,
        })
        .collect()
}
