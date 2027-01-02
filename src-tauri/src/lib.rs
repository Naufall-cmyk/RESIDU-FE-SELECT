pub mod classification_engine;
pub mod db;
pub mod domain;
pub mod energy_cost;
pub mod global_engine;
pub mod ipc;
pub mod route_engine;
pub mod threshold_registry;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("residu-fe-select"));
            let db_path = data_dir.join("residu_fe_select_v2.sqlite");
            let database = db::Database::open_file(&db_path)
                .map_err(|e| Box::new(e) as Box<dyn std::error::Error>)?;
            app.manage(database);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            ipc::validate_material_input,
            ipc::classify_material_cmd,
            ipc::evaluate_recovery_routes_cmd,
            ipc::get_literature_registry_cmd,
            ipc::get_default_classification_rules_cmd,
            ipc::get_default_route_rules_cmd,
            ipc::db_commands::db_create_sample,
            ipc::db_commands::db_list_samples,
            ipc::db_commands::db_update_sample,
            ipc::db_commands::db_delete_sample,
            ipc::db_commands::db_add_measurement,
            ipc::db_commands::db_list_measurements,
            ipc::db_commands::db_delete_measurement,
            ipc::db_commands::db_upsert_mineral_phase,
            ipc::db_commands::db_import_measurements_csv,
            ipc::db_commands::db_export_measurements_csv,
            ipc::db_commands::db_export_bundle_json,
            ipc::db_commands::db_upsert_literature,
            ipc::db_commands::db_list_literature,
            ipc::db_commands::db_create_scenario,
            ipc::db_commands::db_compare_scenarios,
            ipc::db_commands::db_set_setting,
            ipc::db_commands::db_get_setting,
            ipc::db_commands::db_list_audit_records,
            ipc::db_commands::db_backup,
            ipc::db_commands::db_restore,
            ipc::prd_v3_commands::evaluate_global_gates_cmd,
            ipc::prd_v3_commands::get_threshold_registry_cmd,
            ipc::prd_v3_commands::evaluate_k3_k5_sensitivity_cmd,
            ipc::prd_v3_commands::compute_sensible_heat_cmd,
            ipc::prd_v3_commands::compute_stoichiometry_cmd,
            ipc::prd_v3_commands::evaluate_route_cost_cmd,
            ipc::prd_v3_commands::get_manuscript_energy_baselines_cmd,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
