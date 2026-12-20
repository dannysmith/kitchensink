//! The log file. Rust writes to it with the `log` macros, and the front end with
//! `@tauri-apps/plugin-log`, in dev and release builds alike.

use std::panic;

use log::LevelFilter;
use tauri::{Wry, plugin::TauriPlugin};
use tauri_plugin_log::{Builder, RotationStrategy, Target, TargetKind};

pub fn plugin() -> TauriPlugin<Wry> {
    Builder::new()
        .targets([
            Target::new(TargetKind::Stdout),
            Target::new(TargetKind::LogDir { file_name: None }),
        ])
        .level(LevelFilter::Debug)
        // The window and webview libraries log every change of focus
        .level_for("tao", LevelFilter::Info)
        .level_for("wry", LevelFilter::Info)
        // By default the file is deleted each time it reaches 40 KB. Instead, a full
        // one is renamed with its date, and the last two are kept
        .max_file_size(5_000_000)
        .rotation_strategy(RotationStrategy::KeepSome(2))
        .build()
}

/// Logs a panic before it's handled as usual, which in a release build ends the app.
pub fn log_panics() {
    let default_hook = panic::take_hook();
    panic::set_hook(Box::new(move |info| {
        log::error!("{info}");
        log::logger().flush();
        default_hook(info);
    }));
}

/// Says which build this is, at the top of each run.
pub fn log_start(app: &tauri::App) {
    log::info!(
        "{} {} started on {} ({})",
        app.package_info().name,
        app.package_info().version,
        std::env::consts::OS,
        std::env::consts::ARCH
    );
}
