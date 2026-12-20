//! Commands for the quick pane. Its shortcut shows and hides it without them.

use tauri::AppHandle;

use crate::quick_pane;

#[tauri::command]
pub fn show_quick_pane(app: AppHandle) {
    quick_pane::show(&app);
}

#[tauri::command]
pub fn hide_quick_pane(app: AppHandle) {
    quick_pane::hide(&app);
}

/// The shortcut when the settings don't give one
#[tauri::command]
pub fn default_quick_pane_shortcut() -> &'static str {
    quick_pane::DEFAULT_SHORTCUT
}
