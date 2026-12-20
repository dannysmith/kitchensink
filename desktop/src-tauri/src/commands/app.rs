//! Commands about the app itself.

use tauri::{AppHandle, Manager};
use tauri_plugin_opener::OpenerExt;
use tauri_specta::Event;

use crate::{
    error::{AppError, ErrorKind},
    events::RunCommand,
    main_window,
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
pub fn show_main_window(app: AppHandle) -> Result<(), AppError> {
    if let Some(window) = app.get_webview_window(main_window::LABEL) {
        main_window::show_first_time(&window)?;
    }
    Ok(())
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

/// Brings another window forward and asks it to run one of its commands. For the main
/// window it's whatever's in `useAppCommands`
#[tauri::command]
pub fn run_command_in(app: AppHandle, target: &str, command: String) -> Result<(), AppError> {
    if app.get_webview_window(target).is_none() {
        return Err(AppError {
            kind: ErrorKind::Unexpected,
            message: format!("There's no window called {target}"),
        });
    }
    if target == main_window::LABEL {
        main_window::bring_back(&app);
    }
    RunCommand(command).emit_to(&app, target)?;
    Ok(())
}
