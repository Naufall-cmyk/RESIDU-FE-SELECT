use serde::{Deserialize, Serialize};
use std::fmt;

/// Explicit, IPC-serializable errors for persistence, CSV/JSON I/O,
/// migrations, and data-safety guards.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "code", content = "details", rename_all = "snake_case")]
pub enum PersistenceError {
    DatabaseError { message: String },
    MigrationFailed { version: u32, message: String },
    NotFound { entity: String, id: String },
    DuplicateRecord { entity: String, key: String },
    ForeignKeyViolation { message: String },
    ValidationError { field: String, message: String },
    ConfirmationRequired { action: String, message: String },
    DataClassSeparationViolation { message: String },
    CsvParseError { row: Option<usize>, message: String },
    IoError { message: String },
    SerializationError { message: String },
}

impl fmt::Display for PersistenceError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            PersistenceError::DatabaseError { message } => write!(f, "database error: {message}"),
            PersistenceError::MigrationFailed { version, message } => {
                write!(f, "migration v{version} failed: {message}")
            }
            PersistenceError::NotFound { entity, id } => write!(f, "{entity} `{id}` not found"),
            PersistenceError::DuplicateRecord { entity, key } => {
                write!(f, "duplicate {entity} key `{key}`")
            }
            PersistenceError::ForeignKeyViolation { message } => {
                write!(f, "foreign key violation: {message}")
            }
            PersistenceError::ValidationError { field, message } => {
                write!(f, "validation error on `{field}`: {message}")
            }
            PersistenceError::ConfirmationRequired { action, message } => {
                write!(f, "confirmation required for `{action}`: {message}")
            }
            PersistenceError::DataClassSeparationViolation { message } => {
                write!(f, "data class separation violation: {message}")
            }
            PersistenceError::CsvParseError { row, message } => match row {
                Some(r) => write!(f, "CSV error at row {r}: {message}"),
                None => write!(f, "CSV error: {message}"),
            },
            PersistenceError::IoError { message } => write!(f, "I/O error: {message}"),
            PersistenceError::SerializationError { message } => {
                write!(f, "serialization error: {message}")
            }
        }
    }
}

impl std::error::Error for PersistenceError {}

impl From<rusqlite::Error> for PersistenceError {
    fn from(err: rusqlite::Error) -> Self {
        match &err {
            rusqlite::Error::SqliteFailure(ffi, msg) => {
                let text = msg.clone().unwrap_or_else(|| err.to_string());
                match ffi.code {
                    rusqlite::ErrorCode::ConstraintViolation => {
                        let lower = text.to_lowercase();
                        if lower.contains("unique") {
                            PersistenceError::DuplicateRecord {
                                entity: "record".into(),
                                key: text,
                            }
                        } else if lower.contains("foreign key") {
                            PersistenceError::ForeignKeyViolation { message: text }
                        } else if lower.contains("check") {
                            PersistenceError::ValidationError {
                                field: "constraint".into(),
                                message: text,
                            }
                        } else {
                            PersistenceError::DatabaseError { message: text }
                        }
                    }
                    _ => PersistenceError::DatabaseError { message: text },
                }
            }
            rusqlite::Error::QueryReturnedNoRows => PersistenceError::NotFound {
                entity: "record".into(),
                id: "query".into(),
            },
            _ => PersistenceError::DatabaseError {
                message: err.to_string(),
            },
        }
    }
}

impl From<std::io::Error> for PersistenceError {
    fn from(err: std::io::Error) -> Self {
        PersistenceError::IoError {
            message: err.to_string(),
        }
    }
}

impl From<serde_json::Error> for PersistenceError {
    fn from(err: serde_json::Error) -> Self {
        PersistenceError::SerializationError {
            message: err.to_string(),
        }
    }
}
