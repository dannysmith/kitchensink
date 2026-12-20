//! Commands about the app itself.

use tauri::{AppHandle, Manager, WebviewWindow};
use tauri_plugin_opener::OpenerExt;

use crate::{
    error::AppError,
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
