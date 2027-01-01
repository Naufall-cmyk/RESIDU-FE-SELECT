use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

use crate::domain::{
    CriterionRule, IronBearingPhase, LiberationObservation, LiteratureRegistry,
    MaterialCharacterizationInput, PhaseFamily, ScientificCoreError, Unit, VerificationStatus,
};

/// Engine 1 output class.
///
/// NOTE: MaterialClass describes intrinsic residue characterization and data
/// completeness ONLY — it is NEVER a guarantee of Fe recovery and NEVER
/// automatically selects a recovery route.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MaterialClass {
    /// All literature criteria satisfied and Fe liberation explicitly confirmed.
    ClassI,
    /// No strongly unfavorable indicator detected, but one or more parameters
    /// require pretreatment or remain unmeasured/missing.
    ClassII,
    /// Non-oxide Fe-bearing phase detected OR dominant Fe association observed.
    ClassIII,
    /// Belum Dapat Diklasifikasikan: required data missing or total Fe outside
    /// the composite literature evaluation window.
    Bdk,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DataCompleteness {
    High,
    Medium,
    Low,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CheckOutcome {
    Passed,
    Flagged,
    Missing,
    NotApplicable,
    Uncalibrated,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CriterionCheck {
    pub criterion_id: String,
    pub label: String,
    pub outcome: CheckOutcome,
    pub observed: Option<String>,
    pub threshold_summary: String,
    pub unit: Option<Unit>,
    pub verification_status: VerificationStatus,
    pub source_ids: Vec<String>,
    pub note: String,
}

/// Complete rule set for Engine 1 with full provenance metadata per threshold.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ClassificationRuleSet {
    pub version: String,
    pub fe_min_wt_pct: CriterionRule<f64>,
    pub fe_max_wt_pct: CriterionRule<f64>,
    pub oxide_phase_policy: CriterionRule<String>,
    pub p90_max_um: CriterionRule<f64>,
    pub sulfate_roast_min_temp_c: CriterionRule<f64>,
    /// Explicitly stores `value: None` and `Uncalibrated` because source paper
    /// states there is NO calibrated numeric threshold for liberation degree.
    pub numeric_liberation_cutoff: CriterionRule<f64>,
    /// Explicitly stores `value: None` and `NeedsSource` because residual sulfate
    /// numeric cutoff has no primary source yet.
    pub residual_sulfate_cutoff: CriterionRule<f64>,
}

impl ClassificationRuleSet {
    /// Constructs the default literature-backed rule set transcribed from
    /// Table 1 & Figure 2 of *MetalFest ITB 2027 — RESIDU-FE SELECT*.
    pub fn project_literature_defaults() -> Self {
        Self {
            version: "2.0.0-lit-draft".into(),
            fe_min_wt_pct: CriterionRule {
                id: "CLS-FE-MIN".into(),
                name: "Lower Fe total literature window".into(),
                value: Some(19.8),
                unit: Some(Unit::WtPercentFe),
                source_ids: vec!["ref-13".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::LiteratureBacked,
                sample_condition: "Review of 14 red mud samples (Fe2O3 28.3–63.2 wt%); not universal standard".into(),
                notes: "Composite literature window lower bound; calibration on post-Sc-recovery residues still required.".into(),
            },
            fe_max_wt_pct: CriterionRule {
                id: "CLS-FE-MAX".into(),
                name: "Upper Fe total literature window".into(),
                value: Some(48.2),
                unit: Some(Unit::WtPercentFe),
                source_ids: vec!["ref-09".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::LiteratureBacked,
                sample_condition: "High-iron red mud feed TFe 48.23 wt%".into(),
                notes: "Composite literature window upper bound; values outside trigger BDK.".into(),
            },
            oxide_phase_policy: CriterionRule {
                id: "CLS-XRD-PHASE".into(),
                name: "Fe-bearing mineral phase family".into(),
                value: Some("oxide_or_oxyhydroxide_only".into()),
                unit: None,
                source_ids: vec!["ref-06".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::LiteratureBacked,
                sample_condition: "Greek bauxite residue; 500 °C, 2 h, NaOH 20 wt%, 5 vol% H2".into(),
                notes: "Presence of non-oxide Fe phase flags Class III. Goethite fraction cutoff remains uncalibrated.".into(),
            },
            p90_max_um: CriterionRule {
                id: "CLS-P90-MAX".into(),
                name: "P90 magnetic separation feed size".into(),
                value: Some(74.0),
                unit: Some(Unit::Micrometer),
                source_ids: vec!["ref-09".into(), "ref-10".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::NeedsVerification,
                sample_condition: "Reduction product at 1050 °C; magnetic field 0.08–0.1 T".into(),
                notes: "Cross-route applicability beyond carbothermal reduction is indicative and needs verification.".into(),
            },
            sulfate_roast_min_temp_c: CriterionRule {
                id: "CLS-ROAST-TEMP".into(),
                name: "Sulfate roasting decomposition temperature".into(),
                value: Some(700.0),
                unit: Some(Unit::Celsius),
                source_ids: vec!["ref-03".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::LiteratureBacked,
                sample_condition: "Ammonium sulfate roasting; Fe(III)/Al sulfates decompose to oxides while Sc sulfate remains stable".into(),
                notes: "Evaluated only when prior sulfate roasting history is reported.".into(),
            },
            numeric_liberation_cutoff: CriterionRule {
                id: "CLS-LIB-NUM".into(),
                name: "Quantitative Fe liberation degree threshold".into(),
                value: None,
                unit: None,
                source_ids: vec!["ref-06".into(), "ref-14".into()],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::Uncalibrated,
                sample_condition: "Greek bauxite residue (5–6 µm intergrowth reported qualitatively)".into(),
                notes: "Source paper explicitly states no numeric liberation threshold exists yet; uses qualitative observation only.".into(),
            },
            residual_sulfate_cutoff: CriterionRule {
                id: "CLS-SULFATE-RES".into(),
                name: "Quantitative residual sulfate threshold".into(),
                value: None,
                unit: None,
                source_ids: vec![],
                version: "2.0.0-lit-draft".into(),
                verification_status: VerificationStatus::NeedsSource,
                sample_condition: "Post-Sc-recovery residue".into(),
                notes: "No verified quantitative source threshold available in project literature.".into(),
            },
        }
    }

    pub fn validate(&self) -> Result<(), ScientificCoreError> {
        let fe_min =
            self.fe_min_wt_pct
                .value
                .ok_or_else(|| ScientificCoreError::InvalidRuleSet {
                    rule_id: self.fe_min_wt_pct.id.clone(),
                    reason: "fe_min_wt_pct value is required".into(),
                })?;
        let fe_max =
            self.fe_max_wt_pct
                .value
                .ok_or_else(|| ScientificCoreError::InvalidRuleSet {
                    rule_id: self.fe_max_wt_pct.id.clone(),
                    reason: "fe_max_wt_pct value is required".into(),
                })?;
        if !fe_min.is_finite() || !fe_max.is_finite() || fe_min >= fe_max {
            return Err(ScientificCoreError::InvalidRuleSet {
                rule_id: "CLS-FE-WINDOW".into(),
                reason: format!("invalid Fe window [{fe_min}, {fe_max}]"),
            });
        }
        if let Some(p90) = self.p90_max_um.value
            && (!p90.is_finite() || p90 <= 0.0)
        {
            return Err(ScientificCoreError::InvalidRuleSet {
                rule_id: self.p90_max_um.id.clone(),
                reason: "p90_max_um must be positive and finite".into(),
            });
        }
        if let Some(temp) = self.sulfate_roast_min_temp_c.value
            && (!temp.is_finite() || temp < -273.15)
        {
            return Err(ScientificCoreError::InvalidRuleSet {
                rule_id: self.sulfate_roast_min_temp_c.id.clone(),
                reason: "sulfate_roast_min_temp_c must be finite and >= -273.15 °C".into(),
            });
        }
        Ok(())
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ClassificationResult {
    pub sample_id: String,
    pub engine: String,
    pub rule_set_version: String,
    pub material_class: MaterialClass,
    pub completeness: DataCompleteness,
    pub reasons: Vec<String>,
    pub missing_required_fields: Vec<String>,
    pub missing_optional_fields: Vec<String>,
    pub criterion_checks: Vec<CriterionCheck>,
    pub uncalibrated_or_unverified_rules: Vec<String>,
    pub source_dois: Vec<String>,
    pub caveat: String,
}

/// Pure function for **Engine 1 (Material Classification Engine)**.
///
/// Guarantees:
/// - Does NOT call or depend on Recovery Route Evaluation Engine.
/// - Does NOT mutate `input`.
/// - Produces deterministic output independent of XRD phase slice ordering.
/// - Returns `MaterialClass::Bdk` when required XRF/XRD data are missing or Fe
///   is outside the composite literature window.
pub fn classify_material(
    input: &MaterialCharacterizationInput,
    rules: &ClassificationRuleSet,
    registry: &LiteratureRegistry,
) -> Result<ClassificationResult, ScientificCoreError> {
    input.validate()?;
    rules.validate()?;

    let mut checks = Vec::new();
    let mut reasons = Vec::new();
    let mut missing_required = Vec::new();
    let mut used_sources = BTreeSet::new();

    let fe_min = rules.fe_min_wt_pct.value.unwrap_or(f64::NAN);
    let fe_max = rules.fe_max_wt_pct.value.unwrap_or(f64::NAN);

    // Track uncalibrated/unverified rules transparently.
    let mut unverified_rules = Vec::new();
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
            &rules.oxide_phase_policy.id,
            rules.oxide_phase_policy.verification_status,
        ),
        (&rules.p90_max_um.id, rules.p90_max_um.verification_status),
        (
            &rules.sulfate_roast_min_temp_c.id,
            rules.sulfate_roast_min_temp_c.verification_status,
        ),
        (
            &rules.numeric_liberation_cutoff.id,
            rules.numeric_liberation_cutoff.verification_status,
        ),
        (
            &rules.residual_sulfate_cutoff.id,
            rules.residual_sulfate_cutoff.verification_status,
        ),
    ] {
        if status.blocks_final_recommendation() {
            unverified_rules.push(format!("{id} ({status:?})"));
        }
    }

    // 1. Required inputs check (XRF Fe total + XRD non-empty phases)
    if input.total_fe_xrf.is_none() {
        missing_required.push("total_fe_xrf".into());
    }
    let xrd_empty = input
        .fe_bearing_phases_xrd
        .as_ref()
        .is_none_or(|xrd| xrd.value.is_empty());
    if xrd_empty {
        missing_required.push("fe_bearing_phases_xrd".into());
    }

    let missing_optional: Vec<String> = input
        .missing_optional_fields()
        .into_iter()
        .map(String::from)
        .collect();

    if !missing_required.is_empty() {
        reasons.push(format!(
            "Required characterization data missing: {} — classified as BDK without guessing.",
            missing_required.join(", ")
        ));
        return Ok(ClassificationResult {
            sample_id: input.sample_id.clone(),
            engine: "material_classification_engine".into(),
            rule_set_version: rules.version.clone(),
            material_class: MaterialClass::Bdk,
            completeness: DataCompleteness::Low,
            reasons,
            missing_required_fields: missing_required,
            missing_optional_fields: missing_optional,
            criterion_checks: checks,
            uncalibrated_or_unverified_rules: unverified_rules,
            source_dois: Vec::new(),
            caveat: "Class describes characterization & completeness only; it does not predict Fe recovery or select a recovery route.".into(),
        });
    }

    let completeness = if missing_optional.is_empty() {
        DataCompleteness::High
    } else {
        DataCompleteness::Medium
    };

    // 2. Total Fe window check (composite literature window [19.8, 48.2] wt% Fe)
    let fe_val = input.total_fe_xrf.as_ref().expect("checked").value;
    used_sources.extend(rules.fe_min_wt_pct.source_ids.iter().cloned());
    used_sources.extend(rules.fe_max_wt_pct.source_ids.iter().cloned());
    let in_fe_window = fe_val >= fe_min && fe_val <= fe_max;

    checks.push(CriterionCheck {
        criterion_id: "CLS-FE-WINDOW".into(),
        label: "Total Fe (XRF) within literature window".into(),
        outcome: if in_fe_window {
            CheckOutcome::Passed
        } else {
            CheckOutcome::Flagged
        },
        observed: Some(format!("{fe_val:.2} wt% Fe")),
        threshold_summary: format!("{fe_min:.1}–{fe_max:.1} wt% Fe"),
        unit: Some(Unit::WtPercentFe),
        verification_status: rules.fe_min_wt_pct.verification_status,
        source_ids: vec!["ref-13".into(), "ref-09".into()],
        note: "Composite literature range, not a universal industrial standard.".into(),
    });

    if !in_fe_window {
        reasons.push(format!(
            "Total Fe ({fe_val:.2} wt%) is outside the composite literature window ({fe_min:.1}–{fe_max:.1} wt%); classified as BDK."
        ));
        return Ok(ClassificationResult {
            sample_id: input.sample_id.clone(),
            engine: "material_classification_engine".into(),
            rule_set_version: rules.version.clone(),
            material_class: MaterialClass::Bdk,
            completeness,
            reasons,
            missing_required_fields: missing_required,
            missing_optional_fields: missing_optional,
            criterion_checks: checks,
            uncalibrated_or_unverified_rules: unverified_rules,
            source_dois: collect_dois(&used_sources, registry),
            caveat: "Outside literature window; requires domain calibration or expanded primary references.".into(),
        });
    }

    // 3. Canonicalize XRD phases (order-independent!)
    let mut phases: Vec<IronBearingPhase> = input
        .fe_bearing_phases_xrd
        .as_ref()
        .expect("checked")
        .value
        .clone();
    phases.sort();
    phases.dedup();

    let non_oxide_phases: Vec<IronBearingPhase> = phases
        .iter()
        .copied()
        .filter(|p| p.family() == PhaseFamily::NonOxide)
        .collect();
    used_sources.extend(rules.oxide_phase_policy.source_ids.iter().cloned());

    checks.push(CriterionCheck {
        criterion_id: rules.oxide_phase_policy.id.clone(),
        label: "Fe-bearing phase family (XRD)".into(),
        outcome: if non_oxide_phases.is_empty() {
            CheckOutcome::Passed
        } else {
            CheckOutcome::Flagged
        },
        observed: Some(format!("{phases:?}")),
        threshold_summary: "Oxide / oxyhydroxide only".into(),
        unit: None,
        verification_status: rules.oxide_phase_policy.verification_status,
        source_ids: rules.oxide_phase_policy.source_ids.clone(),
        note: rules.oxide_phase_policy.notes.clone(),
    });

    // 4. Fe liberation / association check (qualitative only — numeric cutoff uncalibrated)
    let lib_obs = input
        .fe_liberation
        .as_ref()
        .map(|m| m.value)
        .unwrap_or(LiberationObservation::NotMeasured);
    let dominant_association = matches!(lib_obs, LiberationObservation::DominantAssociation);
    used_sources.extend(rules.numeric_liberation_cutoff.source_ids.iter().cloned());

    checks.push(CriterionCheck {
        criterion_id: rules.numeric_liberation_cutoff.id.clone(),
        label: "Fe liberation / matrix association".into(),
        outcome: match lib_obs {
            LiberationObservation::LiberatedConfirmed => CheckOutcome::Passed,
            LiberationObservation::PartiallyIntergrown => CheckOutcome::Flagged,
            LiberationObservation::DominantAssociation => CheckOutcome::Flagged,
            LiberationObservation::NotMeasured => CheckOutcome::Missing,
        },
        observed: Some(format!("{lib_obs:?}")),
        threshold_summary: "No calibrated numeric cutoff (qualitative observation only)".into(),
        unit: None,
        verification_status: rules.numeric_liberation_cutoff.verification_status,
        source_ids: rules.numeric_liberation_cutoff.source_ids.clone(),
        note: rules.numeric_liberation_cutoff.notes.clone(),
    });

    // Class III triggers immediately per Figure 2: non-oxide Fe phase OR dominant association.
    if !non_oxide_phases.is_empty() || dominant_association {
        if !non_oxide_phases.is_empty() {
            reasons.push(format!(
                "Non-oxide Fe-bearing phase(s) detected via XRD: {non_oxide_phases:?}."
            ));
        }
        if dominant_association {
            reasons.push(
                "Dominant Fe association with Na/Al/Ti or intergrowth observed; limits physical separation.".into(),
            );
        }
        return Ok(ClassificationResult {
            sample_id: input.sample_id.clone(),
            engine: "material_classification_engine".into(),
            rule_set_version: rules.version.clone(),
            material_class: MaterialClass::ClassIII,
            completeness,
            reasons,
            missing_required_fields: missing_required,
            missing_optional_fields: missing_optional,
            criterion_checks: checks,
            uncalibrated_or_unverified_rules: unverified_rules,
            source_dois: collect_dois(&used_sources, registry),
            caveat: "Class III indicates unfavorable phase/association characteristics; not a final route verdict.".into(),
        });
    }

    // 5. P90 check (optional; missing, uncalibrated rule, or above cutoff => Class II)
    let mut requires_class_ii = false;
    used_sources.extend(rules.p90_max_um.source_ids.iter().cloned());

    match (rules.p90_max_um.value, &input.p90_um) {
        (None, obs) => {
            requires_class_ii = true;
            reasons.push("P90 threshold is uncalibrated (no rule value supplied); cannot confirm magnetic feed readiness.".into());
            checks.push(CriterionCheck {
                criterion_id: rules.p90_max_um.id.clone(),
                label: "P90 particle size".into(),
                outcome: CheckOutcome::Uncalibrated,
                observed: obs.as_ref().map(|p| format!("{:.2} µm", p.value)),
                threshold_summary: "Uncalibrated (no threshold value)".into(),
                unit: Some(Unit::Micrometer),
                verification_status: VerificationStatus::Uncalibrated,
                source_ids: rules.p90_max_um.source_ids.clone(),
                note: "Rule value absent; engine does not fall back to an assumed number.".into(),
            });
        }
        (Some(p90_limit), Some(p90)) if p90.value <= p90_limit => {
            checks.push(CriterionCheck {
                criterion_id: rules.p90_max_um.id.clone(),
                label: "P90 particle size".into(),
                outcome: CheckOutcome::Passed,
                observed: Some(format!("{:.2} µm", p90.value)),
                threshold_summary: format!("<= {p90_limit:.1} µm"),
                unit: Some(Unit::Micrometer),
                verification_status: rules.p90_max_um.verification_status,
                source_ids: rules.p90_max_um.source_ids.clone(),
                note: rules.p90_max_um.notes.clone(),
            });
        }
        (Some(p90_limit), Some(p90)) => {
            requires_class_ii = true;
            reasons.push(format!(
                "P90 ({:.2} µm) exceeds indicative literature threshold ({p90_limit:.1} µm) — grinding pretreatment needed.",
                p90.value
            ));
            checks.push(CriterionCheck {
                criterion_id: rules.p90_max_um.id.clone(),
                label: "P90 particle size".into(),
                outcome: CheckOutcome::Flagged,
                observed: Some(format!("{:.2} µm", p90.value)),
                threshold_summary: format!("<= {p90_limit:.1} µm"),
                unit: Some(Unit::Micrometer),
                verification_status: rules.p90_max_um.verification_status,
                source_ids: rules.p90_max_um.source_ids.clone(),
                note: rules.p90_max_um.notes.clone(),
            });
        }
        (Some(p90_limit), None) => {
            requires_class_ii = true;
            reasons.push(
                "P90 particle size is missing; cannot confirm magnetic feed readiness.".into(),
            );
            checks.push(CriterionCheck {
                criterion_id: rules.p90_max_um.id.clone(),
                label: "P90 particle size".into(),
                outcome: CheckOutcome::Missing,
                observed: None,
                threshold_summary: format!("<= {p90_limit:.1} µm"),
                unit: Some(Unit::Micrometer),
                verification_status: rules.p90_max_um.verification_status,
                source_ids: rules.p90_max_um.source_ids.clone(),
                note: "Missing optional measurement caps class at Class II.".into(),
            });
        }
    }

    // 6. Prior sulfate roasting temperature check (if applicable)
    if let Some(roast) = input
        .processing_history
        .as_ref()
        .and_then(|h| h.sulfate_roasting.as_ref())
        && roast.performed
    {
        used_sources.extend(rules.sulfate_roast_min_temp_c.source_ids.iter().cloned());
        match (rules.sulfate_roast_min_temp_c.value, &roast.temperature) {
            (None, obs) => {
                requires_class_ii = true;
                reasons.push(
                    "Sulfate roasting threshold is uncalibrated (no rule value supplied).".into(),
                );
                checks.push(CriterionCheck {
                    criterion_id: rules.sulfate_roast_min_temp_c.id.clone(),
                    label: "Prior sulfate roasting temperature".into(),
                    outcome: CheckOutcome::Uncalibrated,
                    observed: obs.as_ref().map(|t| format!("{:.1} °C", t.value)),
                    threshold_summary: "Uncalibrated (no threshold value)".into(),
                    unit: Some(Unit::Celsius),
                    verification_status: VerificationStatus::Uncalibrated,
                    source_ids: rules.sulfate_roast_min_temp_c.source_ids.clone(),
                    note: "Rule value absent; engine does not fall back to an assumed temperature."
                        .into(),
                });
            }
            (Some(temp_min), Some(temp)) if temp.value >= temp_min => {
                checks.push(CriterionCheck {
                    criterion_id: rules.sulfate_roast_min_temp_c.id.clone(),
                    label: "Prior sulfate roasting temperature".into(),
                    outcome: CheckOutcome::Passed,
                    observed: Some(format!("{:.1} °C", temp.value)),
                    threshold_summary: format!(">= {temp_min:.0} °C"),
                    unit: Some(Unit::Celsius),
                    verification_status: rules.sulfate_roast_min_temp_c.verification_status,
                    source_ids: rules.sulfate_roast_min_temp_c.source_ids.clone(),
                    note: rules.sulfate_roast_min_temp_c.notes.clone(),
                });
            }
            (Some(temp_min), Some(temp)) => {
                requires_class_ii = true;
                reasons.push(format!(
                    "Sulfate roasting temperature ({:.1} °C) is below literature decomposition point ({temp_min:.0} °C); Fe state uncertain.",
                    temp.value
                ));
                checks.push(CriterionCheck {
                    criterion_id: rules.sulfate_roast_min_temp_c.id.clone(),
                    label: "Prior sulfate roasting temperature".into(),
                    outcome: CheckOutcome::Flagged,
                    observed: Some(format!("{:.1} °C", temp.value)),
                    threshold_summary: format!(">= {temp_min:.0} °C"),
                    unit: Some(Unit::Celsius),
                    verification_status: rules.sulfate_roast_min_temp_c.verification_status,
                    source_ids: rules.sulfate_roast_min_temp_c.source_ids.clone(),
                    note: rules.sulfate_roast_min_temp_c.notes.clone(),
                });
            }
            (Some(temp_min), None) => {
                requires_class_ii = true;
                reasons.push(
                    "Sulfate roasting performed, but roasting temperature is missing; Fe state uncertain.".into(),
                );
                checks.push(CriterionCheck {
                    criterion_id: rules.sulfate_roast_min_temp_c.id.clone(),
                    label: "Prior sulfate roasting temperature".into(),
                    outcome: CheckOutcome::Missing,
                    observed: None,
                    threshold_summary: format!(">= {temp_min:.0} °C"),
                    unit: Some(Unit::Celsius),
                    verification_status: rules.sulfate_roast_min_temp_c.verification_status,
                    source_ids: rules.sulfate_roast_min_temp_c.source_ids.clone(),
                    note: "Missing temperature when sulfate roasting is reported caps class at Class II.".into(),
                });
            }
        }
    } else {
        let threshold_summary = rules
            .sulfate_roast_min_temp_c
            .value
            .map(|v| format!(">= {v:.0} °C (if applicable)"))
            .unwrap_or_else(|| "Uncalibrated (if applicable)".into());
        checks.push(CriterionCheck {
            criterion_id: rules.sulfate_roast_min_temp_c.id.clone(),
            label: "Prior sulfate roasting temperature".into(),
            outcome: CheckOutcome::NotApplicable,
            observed: Some("No sulfate roasting history reported".into()),
            threshold_summary,
            unit: Some(Unit::Celsius),
            verification_status: rules.sulfate_roast_min_temp_c.verification_status,
            source_ids: rules.sulfate_roast_min_temp_c.source_ids.clone(),
            note: "Not triggered for this sample.".into(),
        });
    }

    // 7. Residual sulfate quantitative threshold explicitly logged as NeedsSource
    checks.push(CriterionCheck {
        criterion_id: rules.residual_sulfate_cutoff.id.clone(),
        label: "Residual sulfate limit".into(),
        outcome: CheckOutcome::Uncalibrated,
        observed: None,
        threshold_summary: "No quantitative threshold in source literature".into(),
        unit: None,
        verification_status: rules.residual_sulfate_cutoff.verification_status,
        source_ids: Vec::new(),
        note: rules.residual_sulfate_cutoff.notes.clone(),
    });

    // 8. Per Figure 2: without confirmed liberation, maximum class is Class II.
    if lib_obs != LiberationObservation::LiberatedConfirmed {
        requires_class_ii = true;
        reasons.push(match lib_obs {
            LiberationObservation::PartiallyIntergrown => {
                "Fe partially intergrown; maximum class capped at Class II.".into()
            }
            LiberationObservation::NotMeasured => {
                "Fe liberation not measured; maximum class capped at Class II.".into()
            }
            _ => "Fe liberation not confirmed; maximum class capped at Class II.".into(),
        });
    }

    let final_class = if requires_class_ii {
        MaterialClass::ClassII
    } else {
        reasons.push(
            "All literature-backed screening indicators met and qualitative Fe liberation confirmed (note: numeric thresholds still require domain calibration).".into(),
        );
        MaterialClass::ClassI
    };

    Ok(ClassificationResult {
        sample_id: input.sample_id.clone(),
        engine: "material_classification_engine".into(),
        rule_set_version: rules.version.clone(),
        material_class: final_class,
        completeness,
        reasons,
        missing_required_fields: missing_required,
        missing_optional_fields: missing_optional,
        criterion_checks: checks,
        uncalibrated_or_unverified_rules: unverified_rules,
        source_dois: collect_dois(&used_sources, registry),
        caveat: "Material class characterizes input residue only and NEVER determines or guarantees a recovery route.".into(),
    })
}

fn collect_dois(source_ids: &BTreeSet<String>, registry: &LiteratureRegistry) -> Vec<String> {
    let mut dois = Vec::new();
    for id in source_ids {
        if let Some(doi) = registry.find_doi(id)
            && !dois.contains(&doi)
        {
            dois.push(doi);
        }
    }
    dois
}
