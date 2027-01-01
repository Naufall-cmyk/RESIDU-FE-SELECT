use tauri::State;

use crate::db::{
    AuditRecord, CreateMeasurementRequest, CreateSampleRequest, CreateScenarioRequest,
    CsvImportReport, DataClass, Database, LiteratureReferenceRecord, MaterialMeasurementRecord,
    MaterialSampleRecord, MineralPhaseRecord, PersistenceError, Repository, ScenarioComparisonDiff,
    ScenarioEntity, UpdateSampleRequest, UpsertLiteratureRequest, UpsertMineralPhaseRequest, io,
};

#[tauri::command]
pub fn db_create_sample(
    db: State<'_, Database>,
    req: CreateSampleRequest,
) -> Result<MaterialSampleRecord, PersistenceError> {
    db.with_conn(|conn| Repository::create_sample(conn, &req))
}

#[tauri::command]
pub fn db_list_samples(
    db: State<'_, Database>,
    data_class: Option<DataClass>,
) -> Result<Vec<MaterialSampleRecord>, PersistenceError> {
    db.with_conn(|conn| Repository::list_samples(conn, data_class))
}

#[tauri::command]
pub fn db_update_sample(
    db: State<'_, Database>,
    req: UpdateSampleRequest,
) -> Result<MaterialSampleRecord, PersistenceError> {
    db.with_conn(|conn| Repository::update_sample(conn, &req))
}

#[tauri::command]
pub fn db_delete_sample(
    db: State<'_, Database>,
    id: String,
    confirmed: bool,
) -> Result<(), PersistenceError> {
    db.with_conn(|conn| Repository::delete_sample(conn, &id, confirmed))
}

#[tauri::command]
pub fn db_add_measurement(
    db: State<'_, Database>,
    req: CreateMeasurementRequest,
) -> Result<MaterialMeasurementRecord, PersistenceError> {
    db.with_conn(|conn| Repository::add_measurement(conn, &req))
}

#[tauri::command]
pub fn db_list_measurements(
    db: State<'_, Database>,
    sample_id: String,
) -> Result<Vec<MaterialMeasurementRecord>, PersistenceError> {
    db.with_conn(|conn| Repository::list_measurements_for_sample(conn, &sample_id))
}

#[tauri::command]
pub fn db_delete_measurement(
    db: State<'_, Database>,
    id: String,
    confirmed: bool,
) -> Result<(), PersistenceError> {
    db.with_conn(|conn| Repository::delete_measurement(conn, &id, confirmed))
}

#[tauri::command]
pub fn db_upsert_mineral_phase(
    db: State<'_, Database>,
    req: UpsertMineralPhaseRequest,
) -> Result<MineralPhaseRecord, PersistenceError> {
    db.with_conn(|conn| Repository::upsert_mineral_phase(conn, &req))
}

#[tauri::command]
pub fn db_import_measurements_csv(
    db: State<'_, Database>,
    csv_text: String,
    commit: bool,
) -> Result<CsvImportReport, PersistenceError> {
    db.with_conn(|conn| io::import_measurements_csv(conn, &csv_text, commit))
}

#[tauri::command]
pub fn db_export_measurements_csv(
    db: State<'_, Database>,
    data_class: DataClass,
) -> Result<String, PersistenceError> {
    db.with_conn(|conn| io::export_measurements_csv(conn, data_class))
}

#[tauri::command]
pub fn db_export_bundle_json(
    db: State<'_, Database>,
    data_class: DataClass,
) -> Result<String, PersistenceError> {
    db.with_conn(|conn| io::export_bundle_json(conn, data_class))
}

#[tauri::command]
pub fn db_upsert_literature(
    db: State<'_, Database>,
    req: UpsertLiteratureRequest,
) -> Result<LiteratureReferenceRecord, PersistenceError> {
    db.with_conn(|conn| Repository::upsert_literature(conn, &req))
}

#[tauri::command]
pub fn db_list_literature(
    db: State<'_, Database>,
    data_class: Option<DataClass>,
) -> Result<Vec<LiteratureReferenceRecord>, PersistenceError> {
    db.with_conn(|conn| Repository::list_literature(conn, data_class))
}

#[tauri::command]
pub fn db_create_scenario(
    db: State<'_, Database>,
    req: CreateScenarioRequest,
) -> Result<ScenarioEntity, PersistenceError> {
    db.with_conn(|conn| Repository::create_scenario(conn, &req))
}

#[tauri::command]
pub fn db_compare_scenarios(
    db: State<'_, Database>,
    id_a: String,
    id_b: String,
) -> Result<ScenarioComparisonDiff, PersistenceError> {
    db.with_conn(|conn| Repository::compare_scenarios(conn, &id_a, &id_b))
}

#[tauri::command]
pub fn db_set_setting(
    db: State<'_, Database>,
    key: String,
    value_json: String,
) -> Result<(), PersistenceError> {
    db.with_conn(|conn| Repository::set_setting(conn, &key, &value_json))
}

#[tauri::command]
pub fn db_get_setting(
    db: State<'_, Database>,
    key: String,
) -> Result<Option<String>, PersistenceError> {
    db.with_conn(|conn| Repository::get_setting(conn, &key))
}

#[tauri::command]
pub fn db_list_audit_records(
    db: State<'_, Database>,
    limit: Option<usize>,
) -> Result<Vec<AuditRecord>, PersistenceError> {
    db.with_conn(|conn| Repository::list_audit_records(conn, limit.unwrap_or(50)))
}

#[tauri::command]
pub fn db_backup(
    db: State<'_, Database>,
    dest_path: String,
) -> Result<String, PersistenceError> {
    let path = db.backup_to(&dest_path)?;
    Ok(path.to_string_lossy().into_owned())
}

#[tauri::command]
pub fn db_restore(
    db: State<'_, Database>,
    backup_path: String,
    confirmed: bool,
) -> Result<(), PersistenceError> {
    db.restore_from(&backup_path, confirmed)
}
