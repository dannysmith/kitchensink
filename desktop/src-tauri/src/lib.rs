mod bindings;
mod commands;
#[cfg(debug_assertions)]
mod dev_identity;
mod error;
mod logging;

pub fn run() {
    let context = tauri::generate_context!();
    #[cfg(debug_assertions)]
    {
        dev_identity::exit_unless_dev(&context.config().identifier);
        bindings::export();
    }
    logging::log_panics();

    tauri::Builder::default()
        .plugin(logging::plugin())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(bindings::builder().invoke_handler())
        .setup(|app| {
            logging::log_start(app);
            #[cfg(debug_assertions)]
            dev_identity::set_title(app)?;
            Ok(())
        })
        .run(context)
        .expect("error while running tauri application");
}
