use serde::{Deserialize, Serialize};

/// Explicitly labels where a measurement value originated.
/// Never conflates literature data, test fixtures, simulations, or real lab assays.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DataOrigin {
    LaboratoryMeasurement,
    PlantSampling,
    LiteratureValue,
    SimulationInput,
    TestFixture,
}

/// Physical unit identifiers enforced at the type boundary.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Unit {
    WtPercentFe,
    WtPercentFe2O3,
    Micrometer,
    Celsius,
    PercentWeight,
    VolPercent,
    GramsPerKg,
    GramsPerLiter,
    Tesla,
    Minutes,
    DimensionlessRatio,
}

impl Unit {
    pub fn symbol(self) -> &'static str {
        match self {
            Unit::WtPercentFe => "wt% Fe",
            Unit::WtPercentFe2O3 => "wt% Fe2O3",
            Unit::Micrometer => "µm",
            Unit::Celsius => "°C",
            Unit::PercentWeight => "wt%",
            Unit::VolPercent => "vol%",
            Unit::GramsPerKg => "g/kg",
            Unit::GramsPerLiter => "g/L",
            Unit::Tesla => "T",
            Unit::Minutes => "min",
            Unit::DimensionlessRatio => "ratio",
        }
    }
}

/// Analytical / characterization method associated with a measurement.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MeasurementMethod {
    Xrf,
    Xrd,
    LaserDiffraction,
    SemEds,
    AutomatedMineralogy,
    ProcessLog,
    LiteratureCompilation,
    Other(String),
}

/// Provenance-bearing measurement wrapper required for every numeric or
/// qualitative input entering either engine.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MeasuredValue<T> {
    pub value: T,
    pub unit: Unit,
    pub method: MeasurementMethod,
    pub origin: DataOrigin,
    /// ISO-8601 date string (YYYY-MM-DD) when measured or compiled.
    pub recorded_date: String,
    /// Source citation ID, lab report code, DOI, or fixture label.
    pub source_ref: String,
}

impl<T> MeasuredValue<T> {
    pub fn new(
        value: T,
        unit: Unit,
        method: MeasurementMethod,
        origin: DataOrigin,
        recorded_date: impl Into<String>,
        source_ref: impl Into<String>,
    ) -> Self {
        Self {
            value,
            unit,
            method,
            origin,
            recorded_date: recorded_date.into(),
            source_ref: source_ref.into(),
        }
    }
}
