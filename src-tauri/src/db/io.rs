use rusqlite::{Connection, OptionalExtension, params};
use serde::Serialize;
use std::collections::HashMap;

use super::errors::PersistenceError;
use super::models::{
    CsvImportReport, CsvRowError, DataClass, MaterialMeasurementRecord, MaterialSampleRecord,
};
use super::new_entity_id;
use super::repository::Repository;

const REQUIRED_CSV_HEADERS: &[&str] = &[
    "sample_code",
    "name",
    "data_class",
    "sample_date",
    "parameter_key",
    "value",
    "unit",
    "method",
    "source_ref",
];

#[derive(Debug, Serialize)]
pub struct ExportBundle {
    pub schema_version: String,
    pub data_class: DataClass,
    pub samples: Vec<MaterialSampleRecord>,
    pub measurements: Vec<MaterialMeasurementRecord>,
}

/// Validates and imports measurement rows from CSV text.
///
/// Guarantees:
/// - Verifies required header columns before reading rows.
/// - Validates numeric vs text values, `data_class`, ISO dates, and non-empty provenance.
/// - Returns row-by-row errors instead of crashing on malformed CSV.
/// - Commits inside a single SQLite transaction only when `commit = true` and `errors.is_empty()`.
pub fn import_measurements_csv(
    conn: &mut Connection,
    csv_text: &str,
    commit: bool,
) -> Result<CsvImportReport, PersistenceError> {
    let mut reader = csv::ReaderBuilder::new()
        .trim(csv::Trim::All)
        .from_reader(csv_text.as_bytes());

    let headers = reader
        .headers()
        .map_err(|e| PersistenceError::CsvParseError {
            row: Some(1),
            message: e.to_string(),
        })?
        .clone();

    let mut col_idx = HashMap::new();
    for (i, h) in headers.iter().enumerate() {
        col_idx.insert(h.to_lowercase(), i);
    }
    for req in REQUIRED_CSV_HEADERS {
        if !col_idx.contains_key(*req) {
            return Err(PersistenceError::CsvParseError {
                row: Some(1),
                message: format!("missing required column `{req}`"),
            });
        }
    }

    struct ParsedRow {
        sample_code: String,
        name: String,
        data_class: DataClass,
        sample_date: String,
        parameter_key: String,
        numeric_value: Option<f64>,
        text_value: Option<String>,
        unit: String,
        method: String,
        source_ref: String,
    }

    let mut parsed_rows = Vec::new();
    let mut errors = Vec::new();
    let mut total_rows = 0usize;

    for (idx, result) in reader.records().enumerate() {
        let row_number = idx + 2; // 1-indexed including header row
        total_rows += 1;

        let rec = match result {
            Ok(r) => r,
            Err(e) => {
                errors.push(CsvRowError {
                    row_number,
                    field: "row".into(),
                    message: e.to_string(),
                });
                continue;
            }
        };

        let get = |name: &str| -> String {
            col_idx
                .get(name)
                .and_then(|&i| rec.get(i))
                .unwrap_or("")
                .trim()
                .to_string()
        };

        let sample_code = get("sample_code");
        let name = get("name");
        let dc_raw = get("data_class");
        let sample_date = get("sample_date");
        let parameter_key = get("parameter_key");
        let raw_value = get("value");
        let unit = get("unit");
        let method = get("method");
        let source_ref = get("source_ref");

        let mut row_ok = true;
        if sample_code.is_empty() {
            errors.push(CsvRowError {
                row_number,
                field: "sample_code".into(),
                message: "sample_code is required".into(),
            });
            row_ok = false;
        }
        let data_class = match DataClass::parse(&dc_raw) {
            Some(dc) => dc,
            None => {
                errors.push(CsvRowError {
                    row_number,
                    field: "data_class".into(),
                    message: format!(
                        "invalid data_class `{dc_raw}` (expected user_sample, literature, or illustrative)"
                    ),
                });
                row_ok = false;
                DataClass::Illustrative
            }
        };
        if !is_valid_iso_date(&sample_date) {
            errors.push(CsvRowError {
                row_number,
                field: "sample_date".into(),
                message: format!("invalid ISO date `{sample_date}`"),
            });
            row_ok = false;
        }
        if raw_value.is_empty() {
            errors.push(CsvRowError {
                row_number,
                field: "value".into(),
                message: "value must not be empty".into(),
            });
            row_ok = false;
        }
        if unit.is_empty() || source_ref.is_empty() || parameter_key.is_empty() || method.is_empty()
        {
            errors.push(CsvRowError {
                row_number,
                field: "provenance".into(),
                message: "parameter_key, unit, method, and source_ref must not be empty".into(),
            });
            row_ok = false;
        }

        let (numeric_value, text_value) = match raw_value.parse::<f64>() {
            Ok(num) if num.is_finite() => (Some(num), None),
            Ok(_) => {
                errors.push(CsvRowError {
                    row_number,
                    field: "value".into(),
                    message: "numeric value must be finite".into(),
                });
                row_ok = false;
                (None, None)
            }
            Err(_) => {
                if parameter_key.eq_ignore_ascii_case("total_fe_xrf")
                    || parameter_key.eq_ignore_ascii_case("p90_um")
                {
                    errors.push(CsvRowError {
                        row_number,
                        field: "value".into(),
                        message: format!(
                            "`{parameter_key}` requires a numeric value, got `{raw_value}`"
                        ),
                    });
                    row_ok = false;
                    (None, None)
                } else {
                    (None, Some(raw_value))
                }
            }
        };

        if row_ok {
            parsed_rows.push(ParsedRow {
                sample_code,
                name: if name.is_empty() {
                    "Unnamed Sample".into()
                } else {
                    name
                },
                data_class,
                sample_date,
                parameter_key,
                numeric_value,
                text_value,
                unit,
                method,
                source_ref,
            });
        }
    }

    let valid_rows = parsed_rows.len();
    if !commit || !errors.is_empty() {
        return Ok(CsvImportReport {
            total_rows,
            valid_rows,
            imported_samples: 0,
            imported_measurements: 0,
            errors,
            committed: false,
        });
    }

    let tx = conn.transaction()?;
    let mut imported_samples = 0usize;
    let mut imported_measurements = 0usize;

    for row in parsed_rows {
        let existing: Option<(String, String)> = tx
            .query_row(
                "SELECT id, data_class FROM material_samples WHERE sample_code = ?1",
                params![row.sample_code],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .optional()?;

        let sample_id = if let Some((id, existing_dc)) = existing {
            if existing_dc != row.data_class.as_str() {
                return Err(PersistenceError::DataClassSeparationViolation {
                    message: format!(
                        "CSV row for `{}` has data_class `{}`, conflicting with stored `{existing_dc}`",
                        row.sample_code,
                        row.data_class.as_str()
                    ),
                });
            }
            id
        } else {
            let id = new_entity_id("smp");
            tx.execute(
                "INSERT INTO material_samples (id, sample_code, name, data_class, sample_date)
                 VALUES (?1, ?2, ?3, ?4, ?5)",
                params![
                    id,
                    row.sample_code,
                    row.name,
                    row.data_class.as_str(),
                    row.sample_date
                ],
            )?;
            imported_samples += 1;
            id
        };

        let msr_id = new_entity_id("msr");
        tx.execute(
            "INSERT INTO material_measurements
             (id, sample_id, parameter_key, numeric_value, text_value, unit, method, data_origin, data_class, recorded_date, source_ref, verification_status)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'csv_import', ?8, ?9, ?10, 'needs_verification')",
            params![
                msr_id,
                sample_id,
                row.parameter_key,
                row.numeric_value,
                row.text_value,
                row.unit,
                row.method,
                row.data_class.as_str(),
                row.sample_date,
                row.source_ref
            ],
        )?;
        imported_measurements += 1;
    }

    tx.commit()?;

    Ok(CsvImportReport {
        total_rows,
        valid_rows,
        imported_samples,
        imported_measurements,
        errors,
        committed: true,
    })
}

/// Exports samples & measurements strictly filtered by `data_class` as CSV.
pub fn export_measurements_csv(
    conn: &Connection,
    data_class: DataClass,
) -> Result<String, PersistenceError> {
    let mut wtr = csv::Writer::from_writer(Vec::new());
    wtr.write_record([
        "sample_code",
        "name",
        "data_class",
        "sample_date",
        "parameter_key",
        "numeric_value",
        "text_value",
        "unit",
        "method",
        "source_ref",
        "verification_status",
    ])
    .map_err(|e| PersistenceError::CsvParseError {
        row: None,
        message: e.to_string(),
    })?;

    let samples = Repository::list_samples(conn, Some(data_class))?;
    for sample in samples {
        let measurements = Repository::list_measurements_for_sample(conn, &sample.id)?;
        for m in measurements {
            wtr.write_record([
                sample.sample_code.as_str(),
                sample.name.as_str(),
                sample.data_class.as_str(),
                sample.sample_date.as_str(),
                m.parameter_key.as_str(),
                &m.numeric_value.map(|v| v.to_string()).unwrap_or_default(),
                m.text_value.as_deref().unwrap_or(""),
                m.unit.as_str(),
                m.method.as_str(),
                m.source_ref.as_str(),
                m.verification_status.as_str(),
            ])
            .map_err(|e| PersistenceError::CsvParseError {
                row: None,
                message: e.to_string(),
            })?;
        }
    }

    let bytes = wtr.into_inner().map_err(|e| PersistenceError::IoError {
        message: e.to_string(),
    })?;
    String::from_utf8(bytes).map_err(|e| PersistenceError::IoError {
        message: e.to_string(),
    })
}

/// Exports samples & measurements strictly filtered by `data_class` as JSON.
pub fn export_bundle_json(
    conn: &Connection,
    data_class: DataClass,
) -> Result<String, PersistenceError> {
    let samples = Repository::list_samples(conn, Some(data_class))?;
    let mut measurements = Vec::new();
    for s in &samples {
        measurements.extend(Repository::list_measurements_for_sample(conn, &s.id)?);
    }
    let bundle = ExportBundle {
        schema_version: "2.0.0".into(),
        data_class,
        samples,
        measurements,
    };
    serde_json::to_string_pretty(&bundle).map_err(PersistenceError::from)
}

fn is_valid_iso_date(date: &str) -> bool {
    let b = date.trim().as_bytes();
    b.len() == 10
        && b[4] == b'-'
        && b[7] == b'-'
        && b[..4].iter().all(|c| c.is_ascii_digit())
        && b[5..7].iter().all(|c| c.is_ascii_digit())
        && b[8..10].iter().all(|c| c.is_ascii_digit())
}
