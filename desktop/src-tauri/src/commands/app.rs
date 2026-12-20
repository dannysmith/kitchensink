//! Commands about the app itself.

use tauri::{AppHandle, Manager};
use tauri_plugin_opener::OpenerExt;

use crate::error::AppError;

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
