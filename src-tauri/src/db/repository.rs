use rusqlite::{Connection, OptionalExtension, params};
use std::collections::BTreeSet;

use super::errors::PersistenceError;
use super::models::{
    AuditRecord, CreateMeasurementRequest, CreateSampleRequest, CreateScenarioRequest, DataClass,
    LiteratureReferenceRecord, MaterialMeasurementRecord, MaterialSampleRecord, MineralPhaseRecord,
    ParameterDelta, ScenarioComparisonDiff, ScenarioEntity, StoredEvaluationRecord,
    UpdateSampleRequest, UpsertLiteratureRequest, UpsertMineralPhaseRequest,
};
use super::new_entity_id;
use crate::classification_engine::ClassificationResult;
use crate::route_engine::RouteEvaluationResult;

pub struct Repository;

impl Repository {
    // -----------------------------------------------------------------------
    // Samples CRUD
    // -----------------------------------------------------------------------
    pub fn create_sample(
        conn: &mut Connection,
        req: &CreateSampleRequest,
    ) -> Result<MaterialSampleRecord, PersistenceError> {
        validate_non_empty("sample_code", &req.sample_code)?;
        validate_non_empty("name", &req.name)?;
        validate_iso_date("sample_date", &req.sample_date)?;

        let id = new_entity_id("smp");
        let tx = conn.transaction()?;
        tx.execute(
            "INSERT INTO material_samples (id, sample_code, name, origin_site, data_class, sample_date, notes)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                id,
                req.sample_code.trim(),
                req.name.trim(),
                req.origin_site.as_deref().map(str::trim),
                req.data_class.as_str(),
                req.sample_date.trim(),
                req.notes.as_deref().map(str::trim),
            ],
        )
        .map_err(|e| map_duplicate_err(e, "sample", &req.sample_code))?;

        write_audit(
            &tx,
            "material_sample",
            &id,
            "create",
            Some(req.data_class.as_str()),
            Some(&req.sample_code),
            None,
            None,
        )?;
        tx.commit()?;

        Self::get_sample(conn, &id)
    }

    pub fn get_sample(
        conn: &Connection,
        id: &str,
    ) -> Result<MaterialSampleRecord, PersistenceError> {
        conn.query_row(
            "SELECT id, sample_code, name, origin_site, data_class, sample_date, notes, created_at, updated_at
             FROM material_samples WHERE id = ?1",
            params![id],
            row_to_sample,
        )
        .optional()?
        .ok_or_else(|| PersistenceError::NotFound {
            entity: "material_sample".into(),
            id: id.into(),
        })
    }

    pub fn list_samples(
        conn: &Connection,
        data_class: Option<DataClass>,
    ) -> Result<Vec<MaterialSampleRecord>, PersistenceError> {
        let mut out = Vec::new();
        if let Some(dc) = data_class {
            let mut stmt = conn.prepare(
                "SELECT id, sample_code, name, origin_site, data_class, sample_date, notes, created_at, updated_at
                 FROM material_samples WHERE data_class = ?1 ORDER BY created_at DESC",
            )?;
            let rows = stmt.query_map(params![dc.as_str()], row_to_sample)?;
            for r in rows {
                out.push(r?);
            }
        } else {
            let mut stmt = conn.prepare(
                "SELECT id, sample_code, name, origin_site, data_class, sample_date, notes, created_at, updated_at
                 FROM material_samples ORDER BY created_at DESC",
            )?;
            let rows = stmt.query_map([], row_to_sample)?;
            for r in rows {
                out.push(r?);
            }
        }
        Ok(out)
    }

    pub fn update_sample(
        conn: &mut Connection,
        req: &UpdateSampleRequest,
    ) -> Result<MaterialSampleRecord, PersistenceError> {
        validate_non_empty("name", &req.name)?;
        validate_iso_date("sample_date", &req.sample_date)?;

        let tx = conn.transaction()?;
        let affected = tx.execute(
            "UPDATE material_samples
             SET name = ?1, origin_site = ?2, sample_date = ?3, notes = ?4,
                 updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
             WHERE id = ?5",
            params![
                req.name.trim(),
                req.origin_site.as_deref().map(str::trim),
                req.sample_date.trim(),
                req.notes.as_deref().map(str::trim),
                req.id
            ],
        )?;
        if affected == 0 {
            return Err(PersistenceError::NotFound {
                entity: "material_sample".into(),
                id: req.id.clone(),
            });
        }
        write_audit(
            &tx,
            "material_sample",
            &req.id,
            "update",
            None,
            None,
            None,
            None,
        )?;
        tx.commit()?;
        Self::get_sample(conn, &req.id)
    }

    pub fn delete_sample(
        conn: &mut Connection,
        id: &str,
        confirmed: bool,
    ) -> Result<(), PersistenceError> {
        if !confirmed {
            return Err(PersistenceError::ConfirmationRequired {
                action: "delete_sample".into(),
                message: "Deleting a sample removes linked measurements and phases. Explicit confirmation required.".into(),
            });
        }
        let tx = conn.transaction()?;
        let affected = tx.execute("DELETE FROM material_samples WHERE id = ?1", params![id])?;
        if affected == 0 {
            return Err(PersistenceError::NotFound {
                entity: "material_sample".into(),
                id: id.into(),
            });
        }
        write_audit(&tx, "material_sample", id, "delete", None, None, None, None)?;
        tx.commit()?;
        Ok(())
    }

    // -----------------------------------------------------------------------
    // Measurements CRUD
    // -----------------------------------------------------------------------
    pub fn add_measurement(
        conn: &mut Connection,
        req: &CreateMeasurementRequest,
    ) -> Result<MaterialMeasurementRecord, PersistenceError> {
        validate_non_empty("parameter_key", &req.parameter_key)?;
        validate_non_empty("unit", &req.unit)?;
        validate_non_empty("method", &req.method)?;
        validate_non_empty("source_ref", &req.source_ref)?;
        validate_iso_date("recorded_date", &req.recorded_date)?;
        if req.numeric_value.is_none() && req.text_value.is_none() {
            return Err(PersistenceError::ValidationError {
                field: "numeric_value/text_value".into(),
                message: "at least one measurement value must be provided".into(),
            });
        }
        if let Some(num) = req.numeric_value
            && !num.is_finite()
        {
            return Err(PersistenceError::ValidationError {
                field: "numeric_value".into(),
                message: "value must be finite".into(),
            });
        }

        // Enforce strict separation: measurement data_class must match parent sample!
        let sample = Self::get_sample(conn, &req.sample_id)?;
        if sample.data_class != req.data_class {
            return Err(PersistenceError::DataClassSeparationViolation {
                message: format!(
                    "cannot attach `{}` measurement to `{}` sample `{}`",
                    req.data_class.as_str(),
                    sample.data_class.as_str(),
                    sample.sample_code
                ),
            });
        }

        let id = new_entity_id("msr");
        let tx = conn.transaction()?;
        tx.execute(
            "INSERT INTO material_measurements
             (id, sample_id, parameter_key, numeric_value, text_value, unit, method, data_origin, data_class, recorded_date, source_ref, verification_status)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
            params![
                id,
                req.sample_id,
                req.parameter_key.trim(),
                req.numeric_value,
                req.text_value.as_deref().map(str::trim),
                req.unit.trim(),
                req.method.trim(),
                req.data_origin.trim(),
                req.data_class.as_str(),
                req.recorded_date.trim(),
                req.source_ref.trim(),
                req.verification_status.trim(),
            ],
        )?;
        write_audit(
            &tx,
            "material_measurement",
            &id,
            "create",
            Some(req.data_class.as_str()),
            Some(&req.source_ref),
            None,
            None,
        )?;
        tx.commit()?;

        conn.query_row(
            "SELECT id, sample_id, parameter_key, numeric_value, text_value, unit, method, data_origin, data_class, recorded_date, source_ref, verification_status, created_at
             FROM material_measurements WHERE id = ?1",
            params![id],
            row_to_measurement,
        )
        .map_err(PersistenceError::from)
    }

    pub fn list_measurements_for_sample(
        conn: &Connection,
        sample_id: &str,
    ) -> Result<Vec<MaterialMeasurementRecord>, PersistenceError> {
        let mut stmt = conn.prepare(
            "SELECT id, sample_id, parameter_key, numeric_value, text_value, unit, method, data_origin, data_class, recorded_date, source_ref, verification_status, created_at
             FROM material_measurements WHERE sample_id = ?1 ORDER BY created_at DESC",
        )?;
        let rows = stmt.query_map(params![sample_id], row_to_measurement)?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn delete_measurement(
        conn: &mut Connection,
        id: &str,
        confirmed: bool,
    ) -> Result<(), PersistenceError> {
        if !confirmed {
            return Err(PersistenceError::ConfirmationRequired {
                action: "delete_measurement".into(),
                message: "Explicit confirmation required to delete a measurement record.".into(),
            });
        }
        let affected = conn.execute(
            "DELETE FROM material_measurements WHERE id = ?1",
            params![id],
        )?;
        if affected == 0 {
            return Err(PersistenceError::NotFound {
                entity: "material_measurement".into(),
                id: id.into(),
            });
        }
        Ok(())
    }

    // -----------------------------------------------------------------------
    // Mineral Phases
    // -----------------------------------------------------------------------
    pub fn upsert_mineral_phase(
        conn: &mut Connection,
        req: &UpsertMineralPhaseRequest,
    ) -> Result<MineralPhaseRecord, PersistenceError> {
        validate_non_empty("phase_name", &req.phase_name)?;
        validate_non_empty("source_ref", &req.source_ref)?;
        validate_iso_date("recorded_date", &req.recorded_date)?;
        if !matches!(
            req.phase_family.as_str(),
            "oxide" | "oxyhydroxide" | "non_oxide"
        ) {
            return Err(PersistenceError::ValidationError {
                field: "phase_family".into(),
                message: "must be oxide, oxyhydroxide, or non_oxide".into(),
            });
        }

        let id = new_entity_id("phs");
        conn.execute(
            "INSERT INTO mineral_phases (id, sample_id, phase_name, phase_family, method, source_ref, recorded_date)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
             ON CONFLICT(sample_id, phase_name) DO UPDATE SET
               phase_family = excluded.phase_family,
               method = excluded.method,
               source_ref = excluded.source_ref,
               recorded_date = excluded.recorded_date",
            params![
                id,
                req.sample_id,
                req.phase_name.trim(),
                req.phase_family.trim(),
                req.method.trim(),
                req.source_ref.trim(),
                req.recorded_date.trim()
            ],
        )?;
        conn.query_row(
            "SELECT id, sample_id, phase_name, phase_family, method, source_ref, recorded_date, created_at
             FROM mineral_phases WHERE sample_id = ?1 AND phase_name = ?2",
            params![req.sample_id, req.phase_name.trim()],
            |r| {
                Ok(MineralPhaseRecord {
                    id: r.get(0)?,
                    sample_id: r.get(1)?,
                    phase_name: r.get(2)?,
                    phase_family: r.get(3)?,
                    method: r.get(4)?,
                    source_ref: r.get(5)?,
                    recorded_date: r.get(6)?,
                    created_at: r.get(7)?,
                })
            },
        )
        .map_err(PersistenceError::from)
    }

    // -----------------------------------------------------------------------
    // Literature Center & Criterion Links
    // -----------------------------------------------------------------------
    pub fn upsert_literature(
        conn: &mut Connection,
        req: &UpsertLiteratureRequest,
    ) -> Result<LiteratureReferenceRecord, PersistenceError> {
        validate_non_empty("code", &req.code)?;
        validate_non_empty("title", &req.title)?;
        if !(1800..=2200).contains(&req.year) {
            return Err(PersistenceError::ValidationError {
                field: "year".into(),
                message: "publication year must be between 1800 and 2200".into(),
            });
        }
        let id = new_entity_id("lit");
        conn.execute(
            "INSERT INTO literature_references
             (id, code, citation_key, authors, year, title, venue, doi, url, user_summary, data_class, verification_status)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)
             ON CONFLICT(code) DO UPDATE SET
               citation_key = excluded.citation_key,
               authors = excluded.authors,
               year = excluded.year,
               title = excluded.title,
               venue = excluded.venue,
               doi = excluded.doi,
               url = excluded.url,
               user_summary = excluded.user_summary,
               data_class = excluded.data_class,
               verification_status = excluded.verification_status,
               updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')",
            params![
                id,
                req.code.trim(),
                req.citation_key.trim(),
                req.authors.trim(),
                req.year,
                req.title.trim(),
                req.venue.trim(),
                req.doi.as_deref().map(str::trim),
                req.url.as_deref().map(str::trim),
                req.user_summary.as_deref().map(str::trim),
                req.data_class.as_str(),
                req.verification_status.trim(),
            ],
        )?;
        conn.query_row(
            "SELECT id, code, citation_key, authors, year, title, venue, doi, url, user_summary, data_class, verification_status, created_at, updated_at
             FROM literature_references WHERE code = ?1",
            params![req.code.trim()],
            row_to_literature,
        )
        .map_err(PersistenceError::from)
    }

    pub fn list_literature(
        conn: &Connection,
        data_class: Option<DataClass>,
    ) -> Result<Vec<LiteratureReferenceRecord>, PersistenceError> {
        let mut out = Vec::new();
        if let Some(dc) = data_class {
            let mut stmt = conn.prepare(
                "SELECT id, code, citation_key, authors, year, title, venue, doi, url, user_summary, data_class, verification_status, created_at, updated_at
                 FROM literature_references WHERE data_class = ?1 ORDER BY year DESC, code ASC",
            )?;
            for r in stmt.query_map(params![dc.as_str()], row_to_literature)? {
                out.push(r?);
            }
        } else {
            let mut stmt = conn.prepare(
                "SELECT id, code, citation_key, authors, year, title, venue, doi, url, user_summary, data_class, verification_status, created_at, updated_at
                 FROM literature_references ORDER BY year DESC, code ASC",
            )?;
            for r in stmt.query_map([], row_to_literature)? {
                out.push(r?);
            }
        }
        Ok(out)
    }

    pub fn link_criterion_source(
        conn: &Connection,
        criterion_id: &str,
        literature_id: &str,
    ) -> Result<(), PersistenceError> {
        conn.execute(
            "INSERT OR IGNORE INTO criterion_sources (criterion_id, literature_id) VALUES (?1, ?2)",
            params![criterion_id, literature_id],
        )?;
        Ok(())
    }

    // -----------------------------------------------------------------------
    // Persist Classification & Route Evaluation Results
    // -----------------------------------------------------------------------
    pub fn save_classification_result(
        conn: &mut Connection,
        sample_id: &str,
        data_class: DataClass,
        result: &ClassificationResult,
    ) -> Result<StoredEvaluationRecord, PersistenceError> {
        let id = new_entity_id("cls");
        let payload_json = serde_json::to_string(result)?;
        let mat_class = serde_json::to_value(result.material_class)?
            .as_str()
            .unwrap_or("bdk")
            .to_string();
        let comp = serde_json::to_value(result.completeness)?
            .as_str()
            .unwrap_or("low")
            .to_string();
        let tx = conn.transaction()?;
        tx.execute(
            "INSERT INTO classification_results
             (id, sample_id, rule_set_version, material_class, completeness, payload_json, data_class)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                id,
                sample_id,
                result.rule_set_version,
                mat_class,
                comp,
                payload_json,
                data_class.as_str()
            ],
        )?;
        write_audit(
            &tx,
            "classification_result",
            &id,
            "save",
            Some(data_class.as_str()),
            None,
            Some(&result.rule_set_version),
            None,
        )?;
        tx.commit()?;

        Ok(StoredEvaluationRecord {
            id,
            sample_id: sample_id.into(),
            rule_set_version: result.rule_set_version.clone(),
            summary_label: mat_class,
            payload_json,
            data_class,
            evaluated_at: String::new(),
        })
    }

    pub fn save_route_evaluation(
        conn: &mut Connection,
        sample_id: &str,
        data_class: DataClass,
        result: &RouteEvaluationResult,
    ) -> Result<StoredEvaluationRecord, PersistenceError> {
        let id = new_entity_id("rte");
        let payload_json = serde_json::to_string(result)?;
        let rec = result.final_recommended_route.and_then(|r| {
            serde_json::to_value(r)
                .ok()
                .and_then(|v| v.as_str().map(String::from))
        });
        let tx = conn.transaction()?;
        tx.execute(
            "INSERT INTO route_evaluations
             (id, sample_id, rule_set_version, final_recommended_route, blocked_reason, payload_json, data_class)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                id,
                sample_id,
                result.rule_set_version,
                rec,
                result.final_recommendation_blocked_reason,
                payload_json,
                data_class.as_str()
            ],
        )?;
        write_audit(
            &tx,
            "route_evaluation",
            &id,
            "save",
            Some(data_class.as_str()),
            None,
            Some(&result.rule_set_version),
            None,
        )?;
        tx.commit()?;

        Ok(StoredEvaluationRecord {
            id,
            sample_id: sample_id.into(),
            rule_set_version: result.rule_set_version.clone(),
            summary_label: rec.unwrap_or_else(|| "blocked_uncalibrated".into()),
            payload_json,
            data_class,
            evaluated_at: String::new(),
        })
    }

    // -----------------------------------------------------------------------
    // Scenarios CRUD & Input-Only Comparison (never fabricates results)
    // -----------------------------------------------------------------------
    pub fn create_scenario(
        conn: &mut Connection,
        req: &CreateScenarioRequest,
    ) -> Result<ScenarioEntity, PersistenceError> {
        validate_non_empty("code", &req.code)?;
        validate_non_empty("name", &req.name)?;
        // Ensure overrides JSON is valid JSON object
        let parsed: serde_json::Value = serde_json::from_str(&req.parameter_overrides_json)?;
        if !parsed.is_object() {
            return Err(PersistenceError::ValidationError {
                field: "parameter_overrides_json".into(),
                message: "must be a JSON object".into(),
            });
        }
        let sample = Self::get_sample(conn, &req.sample_id)?;
        if sample.data_class != req.data_class {
            return Err(PersistenceError::DataClassSeparationViolation {
                message: "scenario data_class must match referenced sample data_class".into(),
            });
        }

        let id = new_entity_id("scn");
        let tx = conn.transaction()?;
        tx.execute(
            "INSERT INTO scenarios (id, code, name, sample_id, description, parameter_overrides_json, data_class)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                id,
                req.code.trim(),
                req.name.trim(),
                req.sample_id,
                req.description.as_deref().map(str::trim),
                req.parameter_overrides_json,
                req.data_class.as_str(),
            ],
        )
        .map_err(|e| map_duplicate_err(e, "scenario", &req.code))?;
        write_audit(
            &tx,
            "scenario",
            &id,
            "create",
            Some(req.data_class.as_str()),
            Some(&req.code),
            None,
            None,
        )?;
        tx.commit()?;
        Self::get_scenario(conn, &id)
    }

    pub fn get_scenario(conn: &Connection, id: &str) -> Result<ScenarioEntity, PersistenceError> {
        conn.query_row(
            "SELECT id, code, name, sample_id, description, parameter_overrides_json, data_class, evaluation_status, created_at, updated_at
             FROM scenarios WHERE id = ?1",
            params![id],
            row_to_scenario,
        )
        .optional()?
        .ok_or_else(|| PersistenceError::NotFound {
            entity: "scenario".into(),
            id: id.into(),
        })
    }

    pub fn compare_scenarios(
        conn: &Connection,
        id_a: &str,
        id_b: &str,
    ) -> Result<ScenarioComparisonDiff, PersistenceError> {
        let a = Self::get_scenario(conn, id_a)?;
        let b = Self::get_scenario(conn, id_b)?;
        let map_a: serde_json::Map<String, serde_json::Value> =
            serde_json::from_str(&a.parameter_overrides_json)?;
        let map_b: serde_json::Map<String, serde_json::Value> =
            serde_json::from_str(&b.parameter_overrides_json)?;

        let mut keys = BTreeSet::new();
        keys.extend(map_a.keys().cloned());
        keys.extend(map_b.keys().cloned());

        let mut changed = Vec::new();
        for key in keys {
            let va = map_a.get(&key).map(|v| v.to_string());
            let vb = map_b.get(&key).map(|v| v.to_string());
            if va != vb {
                changed.push(ParameterDelta {
                    key,
                    value_a: va,
                    value_b: vb,
                });
            }
        }

        Ok(ScenarioComparisonDiff {
            scenario_a_code: a.code,
            scenario_b_code: b.code,
            same_sample: a.sample_id == b.sample_id,
            sample_a_id: a.sample_id,
            sample_b_id: b.sample_id,
            changed_parameters: changed,
            note: "Comparison reflects declared input deltas only; no simulated metallurgical outcomes are fabricated.".into(),
        })
    }

    // -----------------------------------------------------------------------
    // Application Settings (no secrets allowed)
    // -----------------------------------------------------------------------
    pub fn set_setting(
        conn: &Connection,
        key: &str,
        value_json: &str,
    ) -> Result<(), PersistenceError> {
        let k = key.trim().to_lowercase();
        validate_non_empty("setting.key", &k)?;
        if k.contains("api_key")
            || k.contains("secret")
            || k.contains("password")
            || k.contains("token")
        {
            return Err(PersistenceError::ValidationError {
                field: "setting.key".into(),
                message: "secrets/API keys must not be stored in plain local SQLite settings"
                    .into(),
            });
        }
        let _: serde_json::Value = serde_json::from_str(value_json)?;
        conn.execute(
            "INSERT INTO app_settings (key, value_json, updated_at)
             VALUES (?1, ?2, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
             ON CONFLICT(key) DO UPDATE SET
               value_json = excluded.value_json,
               updated_at = excluded.updated_at",
            params![key.trim(), value_json],
        )?;
        Ok(())
    }

    pub fn get_setting(conn: &Connection, key: &str) -> Result<Option<String>, PersistenceError> {
        conn.query_row(
            "SELECT value_json FROM app_settings WHERE key = ?1",
            params![key.trim()],
            |r| r.get(0),
        )
        .optional()
        .map_err(PersistenceError::from)
    }

    pub fn list_audit_records(
        conn: &Connection,
        limit: usize,
    ) -> Result<Vec<AuditRecord>, PersistenceError> {
        let mut stmt = conn.prepare(
            "SELECT id, entity_type, entity_id, action, data_class, source_ref, rule_version, details_json, created_at
             FROM audit_records ORDER BY created_at DESC LIMIT ?1",
        )?;
        let rows = stmt.query_map(params![limit as i64], |r| {
            Ok(AuditRecord {
                id: r.get(0)?,
                entity_type: r.get(1)?,
                entity_id: r.get(2)?,
                action: r.get(3)?,
                data_class: r.get(4)?,
                source_ref: r.get(5)?,
                rule_version: r.get(6)?,
                details_json: r.get(7)?,
                created_at: r.get(8)?,
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }
}

#[allow(clippy::too_many_arguments)]
fn write_audit(
    conn: &Connection,
    entity_type: &str,
    entity_id: &str,
    action: &str,
    data_class: Option<&str>,
    source_ref: Option<&str>,
    rule_version: Option<&str>,
    details_json: Option<&str>,
) -> Result<(), PersistenceError> {
    let id = new_entity_id("aud");
    conn.execute(
        "INSERT INTO audit_records (id, entity_type, entity_id, action, data_class, source_ref, rule_version, details_json)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        params![id, entity_type, entity_id, action, data_class, source_ref, rule_version, details_json],
    )?;
    Ok(())
}

fn validate_non_empty(field: &str, val: &str) -> Result<(), PersistenceError> {
    if val.trim().is_empty() {
        return Err(PersistenceError::ValidationError {
            field: field.into(),
            message: "must not be empty".into(),
        });
    }
    Ok(())
}

fn validate_iso_date(field: &str, date: &str) -> Result<(), PersistenceError> {
    let bytes = date.trim().as_bytes();
    let ok = bytes.len() == 10
        && bytes[4] == b'-'
        && bytes[7] == b'-'
        && bytes[..4].iter().all(|b| b.is_ascii_digit())
        && bytes[5..7].iter().all(|b| b.is_ascii_digit())
        && bytes[8..10].iter().all(|b| b.is_ascii_digit());
    if !ok {
        return Err(PersistenceError::ValidationError {
            field: field.into(),
            message: format!("invalid ISO date `{date}` (expected YYYY-MM-DD)"),
        });
    }
    Ok(())
}

fn map_duplicate_err(err: rusqlite::Error, entity: &str, key: &str) -> PersistenceError {
    let pe = PersistenceError::from(err);
    match pe {
        PersistenceError::DuplicateRecord { .. } => PersistenceError::DuplicateRecord {
            entity: entity.into(),
            key: key.into(),
        },
        other => other,
    }
}

fn row_to_sample(r: &rusqlite::Row<'_>) -> rusqlite::Result<MaterialSampleRecord> {
    let dc_raw: String = r.get(4)?;
    Ok(MaterialSampleRecord {
        id: r.get(0)?,
        sample_code: r.get(1)?,
        name: r.get(2)?,
        origin_site: r.get(3)?,
        data_class: DataClass::parse(&dc_raw).unwrap_or(DataClass::Illustrative),
        sample_date: r.get(5)?,
        notes: r.get(6)?,
        created_at: r.get(7)?,
        updated_at: r.get(8)?,
    })
}

fn row_to_measurement(r: &rusqlite::Row<'_>) -> rusqlite::Result<MaterialMeasurementRecord> {
    let dc_raw: String = r.get(8)?;
    Ok(MaterialMeasurementRecord {
        id: r.get(0)?,
        sample_id: r.get(1)?,
        parameter_key: r.get(2)?,
        numeric_value: r.get(3)?,
        text_value: r.get(4)?,
        unit: r.get(5)?,
        method: r.get(6)?,
        data_origin: r.get(7)?,
        data_class: DataClass::parse(&dc_raw).unwrap_or(DataClass::Illustrative),
        recorded_date: r.get(9)?,
        source_ref: r.get(10)?,
        verification_status: r.get(11)?,
        created_at: r.get(12)?,
    })
}

fn row_to_literature(r: &rusqlite::Row<'_>) -> rusqlite::Result<LiteratureReferenceRecord> {
    let dc_raw: String = r.get(10)?;
    Ok(LiteratureReferenceRecord {
        id: r.get(0)?,
        code: r.get(1)?,
        citation_key: r.get(2)?,
        authors: r.get(3)?,
        year: r.get(4)?,
        title: r.get(5)?,
        venue: r.get(6)?,
        doi: r.get(7)?,
        url: r.get(8)?,
        user_summary: r.get(9)?,
        data_class: DataClass::parse(&dc_raw).unwrap_or(DataClass::Literature),
        verification_status: r.get(11)?,
        created_at: r.get(12)?,
        updated_at: r.get(13)?,
    })
}

fn row_to_scenario(r: &rusqlite::Row<'_>) -> rusqlite::Result<ScenarioEntity> {
    let dc_raw: String = r.get(6)?;
    Ok(ScenarioEntity {
        id: r.get(0)?,
        code: r.get(1)?,
        name: r.get(2)?,
        sample_id: r.get(3)?,
        description: r.get(4)?,
        parameter_overrides_json: r.get(5)?,
        data_class: DataClass::parse(&dc_raw).unwrap_or(DataClass::Illustrative),
        evaluation_status: r.get(7)?,
        created_at: r.get(8)?,
        updated_at: r.get(9)?,
    })
}
