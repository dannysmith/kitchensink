//! Commands about the app itself.

use tauri::AppHandle;

/// The running app's version, such as `1.2.3`
#[tauri::command]
pub fn get_app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}
