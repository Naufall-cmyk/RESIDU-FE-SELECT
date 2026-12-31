pub mod classification_engine;
pub mod domain;
pub mod ipc;
pub mod route_engine;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            ipc::validate_material_input,
            ipc::classify_material_cmd,
            ipc::evaluate_recovery_routes_cmd,
            ipc::get_literature_registry_cmd,
            ipc::get_default_classification_rules_cmd,
            ipc::get_default_route_rules_cmd,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
