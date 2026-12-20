//! Commands about the app itself.

use tauri::{AppHandle, Manager, WebviewWindow};
use tauri_plugin_opener::OpenerExt;

use tauri_specta::Event;

use crate::{
    error::AppError,
    events::RunCommand,
    main_window, quick_pane,
    quit::{self, AskedBy},
};

/// The running app's version, such as `1.2.3`
#[tauri::command]
pub fn get_app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}

/// Shows the folder the logs are in, in Finder or its equivalent
#[tauri::command]
pub fn open_log_folder(app: AppHandle) -> Result<(), AppError> {
    let folder = app.path().app_log_dir()?;
    app.opener()
        .open_path(folder.to_string_lossy(), None::<&str>)?;
    Ok(())
}

/// Shows the main window for the first time, once the page has something in it
#[tauri::command]
pub fn show_window(window: WebviewWindow) -> Result<(), AppError> {
    Ok(main_window::show_first_time(&window)?)
}

/// Quits, once the page has finished what it's doing
#[tauri::command]
pub fn quit(app: AppHandle) {
    quit::request(&app, AskedBy::Us);
}

/// The page's answer to `QuitRequested`: whether to quit. Without one, it quits now
#[tauri::command]
pub fn answer_quit(app: AppHandle, quit: bool) {
    quit::answer(&app, quit);
}

/// Shows the quick pane, or hides it if it's showing
#[tauri::command]
pub fn toggle_quick_pane(app: AppHandle) {
    quick_pane::toggle(&app);
}

#[tauri::command]
pub fn hide_quick_pane(app: AppHandle) {
    quick_pane::hide(&app);
}

/// The quick pane's shortcut when the settings don't give one
#[tauri::command]
pub fn default_quick_pane_shortcut() -> &'static str {
    quick_pane::DEFAULT_SHORTCUT
}

/// Brings another window forward and asks it to run one of its commands. For the main
/// window it's whatever's in `useAppCommands`
#[tauri::command]
pub fn run_command_in(app: AppHandle, window: &str, command: String) -> Result<(), AppError> {
    if window == main_window::LABEL {
        main_window::bring_back(&app);
    }
    RunCommand(command).emit_to(&app, window)?;
    Ok(())
}
