#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;

use commands::Runtime;
use tauri::{Manager, RunEvent};

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(Runtime::default())
        .invoke_handler(tauri::generate_handler![
            commands::load_preferences,
            commands::pick_path,
            commands::save_installations,
            commands::open_session,
            commands::list_objects,
            commands::search_objects,
            commands::read_object_part,
            commands::read_procedure_draft,
            commands::read_transaction_structure,
            commands::create_procedure,
            commands::save_procedure_source,
            commands::close_session,
        ])
        .build(tauri::generate_context!())
        .expect("Falha ao iniciar o GX Studio")
        .run(|app, event| {
            if let RunEvent::ExitRequested {
                api, code: None, ..
            } = event
            {
                api.prevent_exit();
                if app.state::<Runtime>().request_shutdown() {
                    let app = app.clone();
                    tauri::async_runtime::spawn(async move {
                        app.state::<Runtime>().shutdown().await;
                        app.exit(0);
                    });
                }
            }
        });
}
