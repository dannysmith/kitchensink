#[cfg(debug_assertions)]
mod agent_bridge;
mod bindings;
mod commands;
#[cfg(debug_assertions)]
mod dev_identity;
mod error;
mod events;
mod files;
mod logging;
mod settings;

use tauri::{Manager, RunEvent};
// Only the agent bridge uses it. Cargo would warn about that in a release build
#[cfg(not(debug_assertions))]
use tiny_http as _;

use settings::SettingsFile;

pub fn run() {
    let context = tauri::generate_context!();
    #[cfg(debug_assertions)]
    {
        dev_identity::exit_unless_dev(&context.config().identifier);
        bindings::export();
    }
    logging::log_panics();

    let bindings = bindings::builder();

    tauri::Builder::default()
        .plugin(logging::plugin())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(bindings.invoke_handler())
        .setup(move |app| {
            bindings.mount_events(app)?;
            logging::log_start(app);

            let settings = SettingsFile::open(app.path().app_config_dir()?.join("settings.json"));
            settings::apply(app.handle(), &settings.get().settings);
            app.manage(settings);

            #[cfg(debug_assertions)]
            {
                dev_identity::set_title(app)?;
                agent_bridge::start(app.handle());
            }
            Ok(())
        })
        .build(context)
        .expect("error while building tauri application")
        .run(|_app, event| {
            if let RunEvent::Exit = event {
                #[cfg(debug_assertions)]
                agent_bridge::stop();
            }
        });
}
