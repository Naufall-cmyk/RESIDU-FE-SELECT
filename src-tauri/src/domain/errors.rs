use serde::{Deserialize, Serialize};
use std::fmt;

/// Typed, IPC-serializable errors for validation, provenance, and engine execution.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "code", content = "details", rename_all = "snake_case")]
pub enum ScientificCoreError {
    EmptySampleId,
    InvalidNumericValue {
        field: String,
        value: String,
        reason: String,
    },
    OutOfPhysicalBounds {
        field: String,
        value: f64,
        min: f64,
        max: f64,
        unit: String,
    },
    IncompatibleUnit {
        field: String,
        expected: String,
        actual: String,
    },
    MissingProvenance {
        field: String,
        missing_component: String,
    },
    InvalidDateFormat {
        field: String,
        value: String,
    },
    InvalidRuleSet {
        rule_id: String,
        reason: String,
    },
}

impl fmt::Display for ScientificCoreError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ScientificCoreError::EmptySampleId => {
                write!(f, "sample_id must not be empty")
            }
            ScientificCoreError::InvalidNumericValue {
                field,
                value,
                reason,
            } => write!(f, "invalid numeric value for `{field}` ({value}): {reason}"),
            ScientificCoreError::OutOfPhysicalBounds {
                field,
                value,
                min,
                max,
                unit,
            } => write!(
                f,
                "`{field}` value {value} {unit} is outside physical bounds [{min}, {max}]"
            ),
            ScientificCoreError::IncompatibleUnit {
                field,
                expected,
                actual,
            } => write!(
                f,
                "incompatible unit for `{field}`: expected {expected}, got {actual}"
            ),
            ScientificCoreError::MissingProvenance {
                field,
                missing_component,
            } => write!(
                f,
                "missing provenance component `{missing_component}` on `{field}`"
            ),
            ScientificCoreError::InvalidDateFormat { field, value } => {
                write!(
                    f,
                    "invalid ISO date `{value}` on `{field}` (expected YYYY-MM-DD)"
                )
            }
            ScientificCoreError::InvalidRuleSet { rule_id, reason } => {
                write!(f, "invalid rule configuration `{rule_id}`: {reason}")
            }
        }
    }
}

impl std::error::Error for ScientificCoreError {}
