#[cfg(debug_assertions)]
mod agent_bridge;
mod atproto;
mod bindings;
mod commands;
#[cfg(debug_assertions)]
mod dev_identity;
mod dishes;
mod error;
mod events;
mod files;
mod links;
mod logging;
mod main_window;
mod quick_pane;
mod quit;
mod settings;
mod window_state;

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
        // First, so that a second copy stops before it's done anything
        .plugin(tauri_plugin_single_instance::init(|app, _args, _folder| {
            main_window::bring_back(app);
        }))
        .plugin(logging::plugin())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(bindings.invoke_handler())
        .setup(move |app| {
            bindings.mount_events(app)?;
            logging::log_start(app);

            #[cfg(target_os = "macos")]
            app.handle().plugin(tauri_nspanel::init())?;
            quick_pane::create(app.handle())?;

            let settings = SettingsFile::open(app.path().app_config_dir()?.join("settings.json"));
            // Another app having the quick pane's shortcut shouldn't stop this one starting
            if let Err(error) = settings::apply(app.handle(), &settings.get().settings, None) {
                log::warn!("{}", error.message);
            }
            app.manage(settings);
            app.manage(dishes::Sink::default());
            app.manage(atproto::Atproto::open(app).map_err(|error| error.message)?);

            main_window::create(app)?;
            #[cfg(target_os = "macos")]
            quit::hook_into_macos(app.handle());

            #[cfg(debug_assertions)]
            {
                dev_identity::set_title(app)?;
                agent_bridge::start(app.handle());
                atproto::sign_in_dev_build(app.handle());
            }
            Ok(())
        })
        .build(context)
        .expect("error while building tauri application")
        .run(|app, event| {
            main_window::on_event(app, &event);
            quick_pane::on_event(app, &event);
            if let RunEvent::Exit = event {
                #[cfg(debug_assertions)]
                agent_bridge::stop();
            }
        });
}
