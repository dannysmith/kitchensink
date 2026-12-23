//! The commands the front end can call, the events it can hear, and the TypeScript that types them, which is
//! generated into `src/lib/bindings.ts` and committed.

use tauri_specta::{Builder, collect_commands, collect_events};

use crate::{commands, error::AppError, events, settings::Settings};

/// Every command and event, typed. A command that fails rejects its promise with an `AppError`.
pub fn builder() -> Builder<tauri::Wry> {
    Builder::new()
        // One TypeScript type for each Rust one, not one for each direction. They'd only
        // differ for a type with serde attributes that work one way
        .disable_serde_phases()
        // What the front end starts from until it's asked for the real ones
        .constant("defaultSettings", Settings::default())
        // Promises don't say what they reject with, so no command mentions it
        .typ::<AppError>()
        .commands(collect_commands![
            commands::account::get_account,
            commands::account::suggest_accounts,
            commands::account::sign_in,
            commands::account::stop_signing_in,
            commands::account::sign_out,
            commands::app::get_app_version,
            commands::app::open_log_folder,
            commands::app::show_main_window,
            commands::app::quit,
            commands::app::answer_quit,
            commands::quick_pane::show_quick_pane,
            commands::quick_pane::hide_quick_pane,
            commands::quick_pane::default_quick_pane_shortcut,
            commands::app::run_command_in,
            commands::dishes::list_dishes,
            commands::dishes::add_dish,
            commands::dishes::set_dish_done,
            commands::dishes::delete_dish,
            commands::settings::get_settings,
            commands::settings::open_settings_folder,
            commands::settings::save_settings,
            #[cfg(debug_assertions)]
            commands::debug::debug_fail,
            #[cfg(debug_assertions)]
            commands::debug::debug_look_like,
            #[cfg(debug_assertions)]
            commands::debug::debug_panic,
            #[cfg(debug_assertions)]
            commands::debug::debug_toast,
            #[cfg(debug_assertions)]
            commands::dishes::debug_seed_dishes,
        ])
        .events(collect_events![
            events::AccountChanged,
            events::DishesChanged,
            events::QuitRequested,
            events::RunCommand,
            events::SettingsChanged,
            events::ShowToast
        ])
}

/// Writes the TypeScript. The dev app does it as it starts.
#[cfg(debug_assertions)]
pub fn export() {
    export_to(&path());
}

#[cfg(debug_assertions)]
fn path() -> std::path::PathBuf {
    std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/lib/bindings.ts")
}

#[cfg(debug_assertions)]
fn export_to(path: &std::path::Path) {
    builder()
        .mocks()
        .export(specta_typescript::Typescript::default(), path)
        .expect("the bindings couldn't be written");
}

#[cfg(test)]
mod tests {
    use std::fs;

    /// `bun run bindings`, which writes them without starting the app
    #[test]
    #[ignore = "writes to src/lib/bindings.ts"]
    fn export() {
        super::export();
    }

    #[test]
    fn committed_bindings_match_the_rust() {
        let dir = tempfile::tempdir().unwrap();
        let fresh = dir.path().join("bindings.ts");
        super::export_to(&fresh);

        // Not assert_eq!, which would print both files whole
        assert!(
            fs::read_to_string(fresh).unwrap() == fs::read_to_string(super::path()).unwrap(),
            "src/lib/bindings.ts is out of date. Run `bun run bindings` and commit it"
        );
    }
}
