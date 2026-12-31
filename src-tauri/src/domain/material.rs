use serde::{Deserialize, Serialize};

use super::errors::ScientificCoreError;
use super::measurement::{MeasuredValue, Unit};

/// Broad iron-bearing mineral phase family used for evidence evaluation.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PhaseFamily {
    Oxide,
    Oxyhydroxide,
    NonOxide,
}

/// Specific iron-bearing mineral phases identified via XRD.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum IronBearingPhase {
    Hematite,
    Magnetite,
    Maghemite,
    Goethite,
    Lepidocrocite,
    Ferrihydrite,
    /// Non-oxide phases that may trap or complicate Fe recovery.
    IronSulfate,
    Jarosite,
    Pyrite,
    Siderite,
    IronSilicate,
    SodiumIronAluminosilicate,
    TitaniumIronOxideComplex,
    UnknownNonOxide,
}

impl IronBearingPhase {
    pub fn family(self) -> PhaseFamily {
        match self {
            IronBearingPhase::Hematite
            | IronBearingPhase::Magnetite
            | IronBearingPhase::Maghemite => PhaseFamily::Oxide,
            IronBearingPhase::Goethite
            | IronBearingPhase::Lepidocrocite
            | IronBearingPhase::Ferrihydrite => PhaseFamily::Oxyhydroxide,
            IronBearingPhase::IronSulfate
            | IronBearingPhase::Jarosite
            | IronBearingPhase::Pyrite
            | IronBearingPhase::Siderite
            | IronBearingPhase::IronSilicate
            | IronBearingPhase::SodiumIronAluminosilicate
            | IronBearingPhase::TitaniumIronOxideComplex
            | IronBearingPhase::UnknownNonOxide => PhaseFamily::NonOxide,
        }
    }

    pub fn is_magnetite(self) -> bool {
        matches!(self, IronBearingPhase::Magnetite)
    }

    pub fn is_goethite(self) -> bool {
        matches!(self, IronBearingPhase::Goethite)
    }
}

/// Qualitative observation of iron liberation / matrix association.
/// Note: The project source explicitly reports NO calibrated numeric liberation
/// cutoff yet, so this model intentionally avoids inventing a numeric threshold.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LiberationObservation {
    LiberatedConfirmed,
    PartiallyIntergrown,
    DominantAssociation,
    NotMeasured,
}

/// Prior sulfate roasting history (e.g., ammonium sulfate Sc-recovery route).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SulfateRoastingRecord {
    pub performed: bool,
    pub temperature: Option<MeasuredValue<f64>>,
    pub reagent_note: Option<String>,
}

/// Optional prior processing history accompanying a residue sample.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct ProcessingHistory {
    pub sulfate_roasting: Option<SulfateRoastingRecord>,
    pub prior_reagents: Vec<String>,
    pub prior_leaching_steps: Vec<String>,
    pub naoh_wt_pct: Option<MeasuredValue<f64>>,
    pub notes: Option<String>,
}

/// Canonical, strictly validated input payload shared independently by both
/// engines. Neither engine mutates this structure.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MaterialCharacterizationInput {
    pub sample_id: String,
    pub label: Option<String>,
    /// REQUIRED: Total Fe measured by XRF (unit must be `WtPercentFe`).
    pub total_fe_xrf: Option<MeasuredValue<f64>>,
    /// REQUIRED: Fe-bearing phases identified by XRD (must be non-empty to classify).
    pub fe_bearing_phases_xrd: Option<MeasuredValue<Vec<IronBearingPhase>>>,
    /// OPTIONAL: P90 particle size from laser diffraction (µm).
    pub p90_um: Option<MeasuredValue<f64>>,
    /// OPTIONAL: SEM-EDS / automated mineralogy liberation or association observation.
    pub fe_liberation: Option<MeasuredValue<LiberationObservation>>,
    /// OPTIONAL: Prior processing history (reagents, sulfate roasting temp, leaching).
    pub processing_history: Option<ProcessingHistory>,
}

impl MaterialCharacterizationInput {
    /// Strict input validation for physical sanity, unit compatibility, date
    /// format, and provenance completeness.
    ///
    /// Does NOT reject missing scientific fields (`None`) — missing required
    /// parameters are handled explicitly as `BDK` / `MissingData` inside each
    /// engine so callers receive auditable missing-data diagnostics.
    pub fn validate(&self) -> Result<(), ScientificCoreError> {
        if self.sample_id.trim().is_empty() {
            return Err(ScientificCoreError::EmptySampleId);
        }

        if let Some(fe) = &self.total_fe_xrf {
            validate_provenance("total_fe_xrf", &fe.recorded_date, &fe.source_ref)?;
            if fe.unit != Unit::WtPercentFe {
                return Err(ScientificCoreError::IncompatibleUnit {
                    field: "total_fe_xrf".to_string(),
                    expected: Unit::WtPercentFe.symbol().to_string(),
                    actual: fe.unit.symbol().to_string(),
                });
            }
            validate_finite_range("total_fe_xrf", fe.value, 0.0, 100.0, fe.unit)?;
        }

        if let Some(xrd) = &self.fe_bearing_phases_xrd {
            validate_provenance("fe_bearing_phases_xrd", &xrd.recorded_date, &xrd.source_ref)?;
        }

        if let Some(p90) = &self.p90_um {
            validate_provenance("p90_um", &p90.recorded_date, &p90.source_ref)?;
            if p90.unit != Unit::Micrometer {
                return Err(ScientificCoreError::IncompatibleUnit {
                    field: "p90_um".to_string(),
                    expected: Unit::Micrometer.symbol().to_string(),
                    actual: p90.unit.symbol().to_string(),
                });
            }
            validate_finite_range("p90_um", p90.value, 0.0001, 1_000_000.0, p90.unit)?;
        }

        if let Some(lib) = &self.fe_liberation {
            validate_provenance("fe_liberation", &lib.recorded_date, &lib.source_ref)?;
        }

        if let Some(history) = &self.processing_history {
            if let Some(roast) = &history.sulfate_roasting
                && let Some(temp) = &roast.temperature
            {
                validate_provenance(
                    "processing_history.sulfate_roasting.temperature",
                    &temp.recorded_date,
                    &temp.source_ref,
                )?;
                if temp.unit != Unit::Celsius {
                    return Err(ScientificCoreError::IncompatibleUnit {
                        field: "processing_history.sulfate_roasting.temperature".to_string(),
                        expected: Unit::Celsius.symbol().to_string(),
                        actual: temp.unit.symbol().to_string(),
                    });
                }
                // Physical lower bound: absolute zero (-273.15 °C); upper bound for industrial roasting.
                validate_finite_range(
                    "processing_history.sulfate_roasting.temperature",
                    temp.value,
                    -273.15,
                    3000.0,
                    temp.unit,
                )?;
            }

            if let Some(naoh) = &history.naoh_wt_pct {
                validate_provenance(
                    "processing_history.naoh_wt_pct",
                    &naoh.recorded_date,
                    &naoh.source_ref,
                )?;
                if naoh.unit != Unit::PercentWeight {
                    return Err(ScientificCoreError::IncompatibleUnit {
                        field: "processing_history.naoh_wt_pct".to_string(),
                        expected: Unit::PercentWeight.symbol().to_string(),
                        actual: naoh.unit.symbol().to_string(),
                    });
                }
                validate_finite_range(
                    "processing_history.naoh_wt_pct",
                    naoh.value,
                    0.0,
                    100.0,
                    naoh.unit,
                )?;
            }
        }

        Ok(())
    }

    pub fn has_non_oxide_phase(&self) -> bool {
        self.fe_bearing_phases_xrd
            .as_ref()
            .is_some_and(|xrd| xrd.value.iter().any(|p| p.family() == PhaseFamily::NonOxide))
    }

    pub fn has_oxide_or_oxyhydroxide(&self) -> bool {
        self.fe_bearing_phases_xrd.as_ref().is_some_and(|xrd| {
            xrd.value.iter().any(|p| {
                matches!(
                    p.family(),
                    PhaseFamily::Oxide | PhaseFamily::Oxyhydroxide
                )
            })
        })
    }

    pub fn has_magnetite(&self) -> bool {
        self.fe_bearing_phases_xrd
            .as_ref()
            .is_some_and(|xrd| xrd.value.iter().any(|p| p.is_magnetite()))
    }

    pub fn has_goethite(&self) -> bool {
        self.fe_bearing_phases_xrd
            .as_ref()
            .is_some_and(|xrd| xrd.value.iter().any(|p| p.is_goethite()))
    }

    /// Returns a list of missing optional field identifiers (for transparent data-sufficiency reporting).
    pub fn missing_optional_fields(&self) -> Vec<&'static str> {
        let mut missing = Vec::new();
        if self.p90_um.is_none() {
            missing.push("p90_um");
        }
        match &self.fe_liberation {
            None => missing.push("fe_liberation"),
            Some(m) if m.value == LiberationObservation::NotMeasured => {
                missing.push("fe_liberation")
            }
            Some(_) => {}
        }
        match &self.processing_history {
            None => missing.push("processing_history"),
            Some(h) => {
                if let Some(roast) = &h.sulfate_roasting
                    && roast.performed
                    && roast.temperature.is_none()
                {
                    missing.push("processing_history.sulfate_roasting.temperature");
                }
            }
        }
        missing
    }
}

fn validate_finite_range(
    field: &str,
    value: f64,
    min: f64,
    max: f64,
    unit: Unit,
) -> Result<(), ScientificCoreError> {
    if !value.is_finite() {
        return Err(ScientificCoreError::InvalidNumericValue {
            field: field.to_string(),
            value: format!("{value}"),
            reason: "value must be finite (not NaN or infinity)".to_string(),
        });
    }
    if value < min || value > max {
        return Err(ScientificCoreError::OutOfPhysicalBounds {
            field: field.to_string(),
            value,
            min,
            max,
            unit: unit.symbol().to_string(),
        });
    }
    Ok(())
}

fn validate_provenance(
    field: &str,
    recorded_date: &str,
    source_ref: &str,
) -> Result<(), ScientificCoreError> {
    if source_ref.trim().is_empty() {
        return Err(ScientificCoreError::MissingProvenance {
            field: field.to_string(),
            missing_component: "source_ref".to_string(),
        });
    }
    let d = recorded_date.trim();
    if d.is_empty() {
        return Err(ScientificCoreError::MissingProvenance {
            field: field.to_string(),
            missing_component: "recorded_date".to_string(),
        });
    }
    let bytes = d.as_bytes();
    let valid_iso = bytes.len() == 10
        && bytes[4] == b'-'
        && bytes[7] == b'-'
        && bytes[..4].iter().all(|b| b.is_ascii_digit())
        && bytes[5..7].iter().all(|b| b.is_ascii_digit())
        && bytes[8..10].iter().all(|b| b.is_ascii_digit());
    if !valid_iso {
        return Err(ScientificCoreError::InvalidDateFormat {
            field: field.to_string(),
            value: recorded_date.to_string(),
        });
    }
    Ok(())
}
