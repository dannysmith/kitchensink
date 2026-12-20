//! Commands for reading and changing the settings.

use tauri::{AppHandle, EventTarget, State, WebviewWindow};
use tauri_specta::Event;

use crate::{
    error::AppError,
    events::SettingsChanged,
    settings::{self, LoadedSettings, Settings, SettingsFile},
};

#[tauri::command]
pub fn get_settings(file: State<SettingsFile>) -> LoadedSettings {
    file.get()
}

/// Saves the settings, follows them, and tells the other windows. The one that asked
/// has them already, and may have changed them again since
#[tauri::command(async)]
pub fn save_settings(
    app: AppHandle,
    window: WebviewWindow,
    file: State<SettingsFile>,
    settings: Settings,
) -> Result<(), AppError> {
    file.save(settings.clone())?;
    settings::apply(&app, &settings);
    SettingsChanged(settings).emit_filter(
        &app,
        |target| !matches!(target, EventTarget::WebviewWindow { label } if label == window.label()),
    )?;
    Ok(())
}
