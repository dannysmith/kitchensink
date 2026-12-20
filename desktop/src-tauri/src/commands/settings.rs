//! Commands for reading and changing the settings.

use std::fs;

use tauri::{AppHandle, EventTarget, State, WebviewWindow};
use tauri_plugin_opener::OpenerExt;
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
    let before = file.get().settings;
    let saving =
        settings::apply(&app, &settings, Some(&before)).and_then(|()| file.save(settings.clone()));
    if let Err(error) = saving {
        // Back to what's in the file, which the front end goes back to as well
        let _ = settings::apply(&app, &before, Some(&settings));
        return Err(error);
    }
    SettingsChanged(settings).emit_filter(
        &app,
        |target| !matches!(target, EventTarget::WebviewWindow { label } if label == window.label()),
    )?;
    Ok(())
}

/// Shows the folder the settings are in, in Finder or its equivalent
#[tauri::command]
pub fn open_settings_folder(app: AppHandle, file: State<SettingsFile>) -> Result<(), AppError> {
    fs::create_dir_all(file.folder())?;
    app.opener()
        .open_path(file.folder().to_string_lossy(), None::<&str>)?;
    Ok(())
}
