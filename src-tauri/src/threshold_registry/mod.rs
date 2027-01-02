use serde::{Deserialize, Serialize};

use crate::domain::EvidenceLevel;

/// PRD V3.0 §8.1 — Threshold Registry classification categories.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ThresholdCategory {
    Validated,
    Reference,
    Scenario,
    Uncalibrated,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ThresholdRegistryEntry {
    pub id: String,
    pub parameter: String,
    pub value_display: String,
    pub unit: Option<String>,
    pub category: ThresholdCategory,
    /// True ONLY when validated for post-Sc-recovery residue domain.
    pub active_as_decision_cutoff: bool,
    pub source_ref: String,
    pub notes: String,
}

/// PRD V3.0 §8.2 — Historical thresholds explicitly stored as REFERENCE /
/// UNCALIBRATED records and **deactivated** as universal class cutoffs.
pub fn default_threshold_registry() -> Vec<ThresholdRegistryEntry> {
    vec![
        ThresholdRegistryEntry {
            id: "THR-FE-WINDOW-HIST".into(),
            parameter: "Total Fe (XRF)".into(),
            value_display: "19.8–48.2".into(),
            unit: Some("wt% Fe".into()),
            category: ThresholdCategory::Reference,
            active_as_decision_cutoff: false,
            source_ref: "ref-13 (Khanna 2022), ref-09 (Rao 2013)".into(),
            notes: "Historical literature window only; NOT active as a universal class cutoff without post-Sc calibration.".into(),
        },
        ThresholdRegistryEntry {
            id: "THR-P90-HIST".into(),
            parameter: "P90 particle size".into(),
            value_display: "<= 74".into(),
            unit: Some("µm".into()),
            category: ThresholdCategory::Reference,
            active_as_decision_cutoff: false,
            source_ref: "ref-09 (Rao 2013), ref-10 (Zhu 2012)".into(),
            notes: "Derived from carbothermal reduction roasting; cross-route applicability unverified.".into(),
        },
        ThresholdRegistryEntry {
            id: "THR-ROAST-TEMP-HIST".into(),
            parameter: "Sulfate roasting temperature".into(),
            value_display: "~700".into(),
            unit: Some("°C".into()),
            category: ThresholdCategory::Reference,
            active_as_decision_cutoff: false,
            source_ref: "ref-03 (Meng 2020)".into(),
            notes: "Historical reference only; not a calibrated universal Fe-retention indicator.".into(),
        },
        ThresholdRegistryEntry {
            id: "THR-LIBERATION-NUM".into(),
            parameter: "Fe liberation degree".into(),
            value_display: "Not available".into(),
            unit: None,
            category: ThresholdCategory::Uncalibrated,
            active_as_decision_cutoff: false,
            source_ref: "ref-06, ref-14".into(),
            notes: "No validated numeric cutoff exists yet for post-Sc residue.".into(),
        },
        ThresholdRegistryEntry {
            id: "THR-K3-TEMP-DIFF".into(),
            parameter: "K3 temperature comparability delta".into(),
            value_display: "50 (scenario: 40 / 50 / 60)".into(),
            unit: Some("°C".into()),
            category: ThresholdCategory::Scenario,
            active_as_decision_cutoff: false,
            source_ref: "PRD V3.0 §8.3 design scenario".into(),
            notes: "Affects evidence transferability ONLY; never alters material measurements.".into(),
        },
        ThresholdRegistryEntry {
            id: "THR-K5-COMP-DIFF".into(),
            parameter: "K5 composition comparability delta".into(),
            value_display: "20 (scenario: 15 / 20 / 25)".into(),
            unit: Some("%".into()),
            category: ThresholdCategory::Scenario,
            active_as_decision_cutoff: false,
            source_ref: "PRD V3.0 §8.3 design scenario".into(),
            notes: "Affects evidence transferability ONLY; never alters material measurements.".into(),
        },
    ]
}

/// PRD V3.0 §8.3 — Transferability sensitivity inputs for K3 and K5.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct TransferabilitySensitivityInput {
    pub k3_limit_c: f64,
    pub k5_limit_pct: f64,
    pub observed_temp_delta_c: Option<f64>,
    pub observed_comp_delta_pct: Option<f64>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct TransferabilityScenarioResult {
    pub k3_limit_c: f64,
    pub k5_limit_pct: f64,
    pub k3_pass: Option<bool>,
    pub k5_pass: Option<bool>,
    pub resulting_evidence_level: EvidenceLevel,
    pub disclaimer: String,
}

/// Evaluates K3/K5 transferability scenario without mutating baseline or
/// material measurement values.
pub fn evaluate_k3_k5_scenario(
    input: &TransferabilitySensitivityInput,
) -> TransferabilityScenarioResult {
    let k3_pass = input
        .observed_temp_delta_c
        .map(|d| d.abs() <= input.k3_limit_c);
    let k5_pass = input
        .observed_comp_delta_pct
        .map(|d| d.abs() <= input.k5_limit_pct);

    let level = match (k3_pass, k5_pass) {
        (Some(true), Some(true)) => EvidenceLevel::High,
        (Some(false), Some(false)) => EvidenceLevel::Low,
        (None, None) => EvidenceLevel::Low,
        _ => EvidenceLevel::Medium,
    };

    TransferabilityScenarioResult {
        k3_limit_c: input.k3_limit_c,
        k5_limit_pct: input.k5_limit_pct,
        k3_pass,
        k5_pass,
        resulting_evidence_level: level,
        disclaimer:
            "Sensitivity test updates evidence transferability classification only — not experimental validation or a change to measured material data."
                .into(),
    }
}
