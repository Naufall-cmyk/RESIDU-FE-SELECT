use rusqlite::Connection;

use super::errors::PersistenceError;

pub const LATEST_SCHEMA_VERSION: u32 = 1;

struct Migration {
    version: u32,
    name: &'static str,
    sql: &'static str,
}

const MIGRATIONS: &[Migration] = &[Migration {
    version: 1,
    name: "initial_residu_fe_select_2_schema",
    sql: r#"
CREATE TABLE IF NOT EXISTS material_samples (
    id TEXT PRIMARY KEY NOT NULL,
    sample_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    origin_site TEXT,
    data_class TEXT NOT NULL CHECK (data_class IN ('user_sample', 'literature', 'illustrative')),
    sample_date TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS material_measurements (
    id TEXT PRIMARY KEY NOT NULL,
    sample_id TEXT NOT NULL,
    parameter_key TEXT NOT NULL,
    numeric_value REAL,
    text_value TEXT,
    unit TEXT NOT NULL,
    method TEXT NOT NULL,
    data_origin TEXT NOT NULL,
    data_class TEXT NOT NULL CHECK (data_class IN ('user_sample', 'literature', 'illustrative')),
    recorded_date TEXT NOT NULL,
    source_ref TEXT NOT NULL,
    verification_status TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (sample_id) REFERENCES material_samples(id) ON DELETE CASCADE,
    CHECK (numeric_value IS NOT NULL OR text_value IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_measurements_sample ON material_measurements(sample_id);
CREATE INDEX IF NOT EXISTS idx_measurements_param ON material_measurements(parameter_key);
CREATE INDEX IF NOT EXISTS idx_measurements_class ON material_measurements(data_class);

CREATE TABLE IF NOT EXISTS mineral_phases (
    id TEXT PRIMARY KEY NOT NULL,
    sample_id TEXT NOT NULL,
    phase_name TEXT NOT NULL,
    phase_family TEXT NOT NULL CHECK (phase_family IN ('oxide', 'oxyhydroxide', 'non_oxide')),
    method TEXT NOT NULL,
    source_ref TEXT NOT NULL,
    recorded_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    UNIQUE (sample_id, phase_name),
    FOREIGN KEY (sample_id) REFERENCES material_samples(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_phases_sample ON mineral_phases(sample_id);

CREATE TABLE IF NOT EXISTS literature_references (
    id TEXT PRIMARY KEY NOT NULL,
    code TEXT NOT NULL UNIQUE,
    citation_key TEXT NOT NULL,
    authors TEXT NOT NULL,
    year INTEGER NOT NULL CHECK (year >= 1800 AND year <= 2200),
    title TEXT NOT NULL,
    venue TEXT NOT NULL,
    doi TEXT,
    url TEXT,
    user_summary TEXT,
    data_class TEXT NOT NULL CHECK (data_class IN ('user_sample', 'literature', 'illustrative')),
    verification_status TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_lit_class ON literature_references(data_class);

CREATE TABLE IF NOT EXISTS criteria_versions (
    id TEXT PRIMARY KEY NOT NULL,
    engine TEXT NOT NULL CHECK (engine IN ('classification', 'route')),
    criterion_code TEXT NOT NULL,
    version TEXT NOT NULL,
    value_json TEXT,
    unit TEXT,
    verification_status TEXT NOT NULL,
    source_id TEXT,
    sample_condition TEXT NOT NULL,
    notes TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    UNIQUE (engine, criterion_code, version),
    FOREIGN KEY (source_id) REFERENCES literature_references(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS criterion_sources (
    criterion_id TEXT NOT NULL,
    literature_id TEXT NOT NULL,
    PRIMARY KEY (criterion_id, literature_id),
    FOREIGN KEY (criterion_id) REFERENCES criteria_versions(id) ON DELETE CASCADE,
    FOREIGN KEY (literature_id) REFERENCES literature_references(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS classification_results (
    id TEXT PRIMARY KEY NOT NULL,
    sample_id TEXT NOT NULL,
    rule_set_version TEXT NOT NULL,
    material_class TEXT NOT NULL CHECK (material_class IN ('class_i', 'class_ii', 'class_iii', 'bdk')),
    completeness TEXT NOT NULL CHECK (completeness IN ('high', 'medium', 'low')),
    payload_json TEXT NOT NULL,
    data_class TEXT NOT NULL CHECK (data_class IN ('user_sample', 'literature', 'illustrative')),
    evaluated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (sample_id) REFERENCES material_samples(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_class_res_sample ON classification_results(sample_id);

CREATE TABLE IF NOT EXISTS route_evaluations (
    id TEXT PRIMARY KEY NOT NULL,
    sample_id TEXT NOT NULL,
    rule_set_version TEXT NOT NULL,
    final_recommended_route TEXT,
    blocked_reason TEXT,
    payload_json TEXT NOT NULL,
    data_class TEXT NOT NULL CHECK (data_class IN ('user_sample', 'literature', 'illustrative')),
    evaluated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (sample_id) REFERENCES material_samples(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_route_eval_sample ON route_evaluations(sample_id);

CREATE TABLE IF NOT EXISTS scenarios (
    id TEXT PRIMARY KEY NOT NULL,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    sample_id TEXT NOT NULL,
    description TEXT,
    parameter_overrides_json TEXT NOT NULL,
    data_class TEXT NOT NULL CHECK (data_class IN ('user_sample', 'literature', 'illustrative')),
    evaluation_status TEXT NOT NULL DEFAULT 'not_executed',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (sample_id) REFERENCES material_samples(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_scenarios_sample ON scenarios(sample_id);

CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS audit_records (
    id TEXT PRIMARY KEY NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    action TEXT NOT NULL,
    data_class TEXT,
    source_ref TEXT,
    rule_version TEXT,
    details_json TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_records(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_records(created_at);
"#,
}];

pub fn run_migrations(conn: &mut Connection) -> Result<u32, PersistenceError> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS schema_migrations (
            version INTEGER PRIMARY KEY NOT NULL,
            name TEXT NOT NULL,
            applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
        );",
    )?;

    let mut current: u32 = conn
        .query_row(
            "SELECT COALESCE(MAX(version), 0) FROM schema_migrations",
            [],
            |row| row.get(0),
        )
        .unwrap_or(0);

    for mig in MIGRATIONS {
        if mig.version <= current {
            continue;
        }
        let tx = conn
            .transaction()
            .map_err(|e| PersistenceError::MigrationFailed {
                version: mig.version,
                message: e.to_string(),
            })?;
        tx.execute_batch(mig.sql)
            .map_err(|e| PersistenceError::MigrationFailed {
                version: mig.version,
                message: e.to_string(),
            })?;
        tx.execute(
            "INSERT INTO schema_migrations (version, name) VALUES (?1, ?2)",
            rusqlite::params![mig.version, mig.name],
        )
        .map_err(|e| PersistenceError::MigrationFailed {
            version: mig.version,
            message: e.to_string(),
        })?;
        tx.commit().map_err(|e| PersistenceError::MigrationFailed {
            version: mig.version,
            message: e.to_string(),
        })?;
        current = mig.version;
    }

    Ok(current)
}
