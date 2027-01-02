use serde::{Deserialize, Serialize};

use super::material::IronBearingPhase;
use super::measurement::MeasuredValue;

/// PRD V3.0 §3.4 — Evidence comparability level (NOT probability of success).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum EvidenceLevel {
    High,
    Medium,
    Low,
}

/// PRD V3.0 §3.2 — Five distinct analytical measurement states.
/// `NotDetected` must NEVER be conflated with `NotAnalyzed` or `Unknown`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MeasurementStatus {
    Detected,
    NotDetected,
    NotAnalyzed,
    Unknown,
    Inconclusive,
}

/// Phase-level XRD observation carrying explicit detection status, detection
/// limit, method, source, and comparability level.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PhaseObservation {
    pub phase: IronBearingPhase,
    pub status: MeasurementStatus,
    pub detection_limit_wt_pct: Option<f64>,
    pub method: String,
    pub source_ref: String,
    pub evidence_level: EvidenceLevel,
    pub note: Option<String>,
}

/// PRD V3.0 §3.1 — The seven chemical parameters retained by the system.
/// None are turned into zero when missing; none carry invented thresholds.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct ChemicalComposition7 {
    pub fe: Option<MeasuredValue<f64>>,
    pub sio2: Option<MeasuredValue<f64>>,
    pub al2o3: Option<MeasuredValue<f64>>,
    pub na2o: Option<MeasuredValue<f64>>,
    pub cao: Option<MeasuredValue<f64>>,
    pub tio2: Option<MeasuredValue<f64>>,
    pub sulfur: Option<MeasuredValue<f64>>,
}

impl ChemicalComposition7 {
    pub fn missing_parameters(&self) -> Vec<&'static str> {
        let mut out = Vec::new();
        if self.fe.is_none() {
            out.push("Fe");
        }
        if self.sio2.is_none() {
            out.push("SiO2");
        }
        if self.al2o3.is_none() {
            out.push("Al2O3");
        }
        if self.na2o.is_none() {
            out.push("Na2O");
        }
        if self.cao.is_none() {
            out.push("CaO");
        }
        if self.tio2.is_none() {
            out.push("TiO2");
        }
        if self.sulfur.is_none() {
            out.push("S");
        }
        out
    }
}

/// Scandium extraction route upstream of this residue (for G0 & G2 gates).
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ScRouteType {
    /// Target domain of PRD V3.0 §4 G2 strict domain restriction.
    SulfationRoastingWaterLeaching,
    /// Verified upstream route outside the study domain.
    Other(String),
    /// Upstream route not yet known / documented.
    Unknown,
    /// Conflicting or ambiguous route records.
    Ambiguous,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ScRouteHistory {
    pub route: ScRouteType,
    pub verified: bool,
    pub source_ref: String,
    pub sample_stage: Option<String>,
    pub evidence_level: EvidenceLevel,
    pub note: Option<String>,
}

/// Input evidence for G1 (Fe depletion / feed eligibility).
/// Total Fe alone is NEVER sufficient to declare Fe depletion or recovery.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub enum FeDepletionEvidence {
    ConfirmedDepleted {
        criterion_ref: String,
        source_ref: String,
        evidence_level: EvidenceLevel,
    },
    FeAvailable {
        source_ref: String,
        evidence_level: EvidenceLevel,
    },
    InsufficientData,
}
