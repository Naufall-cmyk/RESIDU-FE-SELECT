use serde::{Deserialize, Serialize};

/// Strict top-level partition preventing `illustrative` layout placeholders
/// from mixing with `user_sample` or `literature` records.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DataClass {
    UserSample,
    Literature,
    Illustrative,
}

impl DataClass {
    pub fn as_str(self) -> &'static str {
        match self {
            DataClass::UserSample => "user_sample",
            DataClass::Literature => "literature",
            DataClass::Illustrative => "illustrative",
        }
    }

    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_lowercase().as_str() {
            "user_sample" => Some(DataClass::UserSample),
            "literature" => Some(DataClass::Literature),
            "illustrative" => Some(DataClass::Illustrative),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MaterialSampleRecord {
    pub id: String,
    pub sample_code: String,
    pub name: String,
    pub origin_site: Option<String>,
    pub data_class: DataClass,
    pub sample_date: String,
    pub notes: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CreateSampleRequest {
    pub sample_code: String,
    pub name: String,
    pub origin_site: Option<String>,
    pub data_class: DataClass,
    pub sample_date: String,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct UpdateSampleRequest {
    pub id: String,
    pub name: String,
    pub origin_site: Option<String>,
    pub sample_date: String,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MaterialMeasurementRecord {
    pub id: String,
    pub sample_id: String,
    pub parameter_key: String,
    pub numeric_value: Option<f64>,
    pub text_value: Option<String>,
    pub unit: String,
    pub method: String,
    pub data_origin: String,
    pub data_class: DataClass,
    pub recorded_date: String,
    pub source_ref: String,
    pub verification_status: String,
    pub created_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CreateMeasurementRequest {
    pub sample_id: String,
    pub parameter_key: String,
    pub numeric_value: Option<f64>,
    pub text_value: Option<String>,
    pub unit: String,
    pub method: String,
    pub data_origin: String,
    pub data_class: DataClass,
    pub recorded_date: String,
    pub source_ref: String,
    pub verification_status: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MineralPhaseRecord {
    pub id: String,
    pub sample_id: String,
    pub phase_name: String,
    pub phase_family: String,
    pub method: String,
    pub source_ref: String,
    pub recorded_date: String,
    pub created_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct UpsertMineralPhaseRequest {
    pub sample_id: String,
    pub phase_name: String,
    pub phase_family: String,
    pub method: String,
    pub source_ref: String,
    pub recorded_date: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct LiteratureReferenceRecord {
    pub id: String,
    pub code: String,
    pub citation_key: String,
    pub authors: String,
    pub year: i32,
    pub title: String,
    pub venue: String,
    pub doi: Option<String>,
    pub url: Option<String>,
    pub user_summary: Option<String>,
    pub data_class: DataClass,
    pub verification_status: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct UpsertLiteratureRequest {
    pub code: String,
    pub citation_key: String,
    pub authors: String,
    pub year: i32,
    pub title: String,
    pub venue: String,
    pub doi: Option<String>,
    pub url: Option<String>,
    pub user_summary: Option<String>,
    pub data_class: DataClass,
    pub verification_status: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CriterionVersionRecord {
    pub id: String,
    pub engine: String,
    pub criterion_code: String,
    pub version: String,
    pub value_json: Option<String>,
    pub unit: Option<String>,
    pub verification_status: String,
    pub source_id: Option<String>,
    pub sample_condition: String,
    pub notes: String,
    pub created_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ScenarioEntity {
    pub id: String,
    pub code: String,
    pub name: String,
    pub sample_id: String,
    pub description: Option<String>,
    /// User-declared parameter modifications (JSON object). Never fabricates results.
    pub parameter_overrides_json: String,
    pub data_class: DataClass,
    pub evaluation_status: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CreateScenarioRequest {
    pub code: String,
    pub name: String,
    pub sample_id: String,
    pub description: Option<String>,
    pub parameter_overrides_json: String,
    pub data_class: DataClass,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ScenarioComparisonDiff {
    pub scenario_a_code: String,
    pub scenario_b_code: String,
    pub same_sample: bool,
    pub sample_a_id: String,
    pub sample_b_id: String,
    pub changed_parameters: Vec<ParameterDelta>,
    pub note: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ParameterDelta {
    pub key: String,
    pub value_a: Option<String>,
    pub value_b: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct AuditRecord {
    pub id: String,
    pub entity_type: String,
    pub entity_id: String,
    pub action: String,
    pub data_class: Option<String>,
    pub source_ref: Option<String>,
    pub rule_version: Option<String>,
    pub details_json: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct StoredEvaluationRecord {
    pub id: String,
    pub sample_id: String,
    pub rule_set_version: String,
    pub summary_label: String,
    pub payload_json: String,
    pub data_class: DataClass,
    pub evaluated_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CsvRowError {
    pub row_number: usize,
    pub field: String,
    pub message: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CsvImportReport {
    pub total_rows: usize,
    pub valid_rows: usize,
    pub imported_samples: usize,
    pub imported_measurements: usize,
    pub errors: Vec<CsvRowError>,
    pub committed: bool,
}
