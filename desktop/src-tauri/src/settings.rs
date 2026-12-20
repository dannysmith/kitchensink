//! The app's settings. Rust holds them and keeps them in a file, and every window has
//! a copy (`src/stores/settingsStore.ts`).

use std::{
    fs, io,
    path::{Path, PathBuf},
    sync::Mutex,
    time::{SystemTime, UNIX_EPOCH},
};

use serde::{Deserialize, Serialize};
use specta::Type;
use tauri::AppHandle;

use crate::{
    error::{AppError, ErrorKind},
    files::write_safely,
};

/// Every setting, and its default. To add one, add a field, and its value to `default`.
/// A file from before it was added gets the default.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Type)]
#[serde(default, rename_all = "camelCase")]
pub struct Settings {
    pub theme: Theme,
}

// Written out, so that every default is in one place
#[allow(clippy::derivable_impls)]
impl Default for Settings {
    fn default() -> Self {
        Self {
            theme: Theme::System,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub enum Theme {
    System,
    Light,
    Dark,
}

/// The settings as a window first gets them
#[derive(Debug, Clone, PartialEq, Serialize, Type)]
pub struct LoadedSettings {
    pub settings: Settings,
    /// What went wrong with the file, if something did, to tell the user
    pub problem: Option<String>,
}

/// The settings in use, and the file they're kept in.
pub struct SettingsFile {
    path: PathBuf,
    loaded: Mutex<LoadedSettings>,
    /// Off if there's a file that can't be read or moved, which saving would destroy
    can_save: bool,
}

impl SettingsFile {
    /// Reads the file. One that isn't there means the defaults. One that can't be read
    /// is moved aside, never lost, and the defaults are used.
    pub fn open(path: PathBuf) -> Self {
        let (settings, problem, can_save) = match read(&path) {
            Ok(settings) => (settings, None, true),
            Err(error) => {
                log::error!("Couldn't read {}: {error}", path.display());
                let (problem, can_save) = match set_aside(&path) {
                    Ok(kept) => (format!("The old ones are in {}", kept.display()), true),
                    Err(_) => ("Any changes won't be saved".into(), false),
                };
                (Settings::default(), Some(problem), can_save)
            }
        };
        Self {
            path,
            loaded: Mutex::new(LoadedSettings { settings, problem }),
            can_save,
        }
    }

    pub fn get(&self) -> LoadedSettings {
        self.loaded.lock().unwrap().clone()
    }

    pub fn save(&self, settings: Settings) -> Result<(), AppError> {
        if !self.can_save {
            return Err(AppError {
                kind: ErrorKind::CouldNotSave,
                message: format!("{} can't be read or moved", self.path.display()),
            });
        }
        // Held until the file's written, so two windows can't save at once
        let mut loaded = self.loaded.lock().unwrap();
        let json = serde_json::to_string_pretty(&settings).map_err(io::Error::from)?;
        write_safely(&self.path, &json)?;
        loaded.settings = settings;
        Ok(())
    }
}

fn read(path: &Path) -> io::Result<Settings> {
    match fs::read_to_string(path) {
        Ok(json) => Ok(serde_json::from_str(&json)?),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(Settings::default()),
        Err(error) => Err(error),
    }
}

/// Renames a file so that a new one can take its place, and says where it went.
fn set_aside(path: &Path) -> io::Result<PathBuf> {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default();
    let kept = path.with_extension(format!("broken-{}.json", now.as_secs()));
    fs::rename(path, &kept)?;
    Ok(kept)
}

/// Makes the app follow its settings. Called as it starts and after every change.
pub fn apply(app: &AppHandle, settings: &Settings) {
    // For every window, menu and dialog. `None` follows the system
    app.set_theme(match settings.theme {
        Theme::System => None,
        Theme::Light => Some(tauri::Theme::Light),
        Theme::Dark => Some(tauri::Theme::Dark),
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dark() -> Settings {
        Settings { theme: Theme::Dark }
    }

    #[test]
    fn saves_settings_that_are_there_the_next_time() {
        let folder = tempfile::tempdir().unwrap();
        let path = folder.path().join("settings.json");

        let file = SettingsFile::open(path.clone());
        assert_eq!(file.get().settings, Settings::default());
        file.save(dark()).unwrap();

        assert_eq!(file.get().settings, dark());
        assert_eq!(SettingsFile::open(path).get().settings, dark());
    }

    #[test]
    fn a_setting_the_file_lacks_has_its_default() {
        let folder = tempfile::tempdir().unwrap();
        let path = folder.path().join("settings.json");
        fs::write(&path, r#"{ "somethingOld": true }"#).unwrap();

        let loaded = SettingsFile::open(path).get();
        assert_eq!(loaded.settings, Settings::default());
        assert_eq!(loaded.problem, None);
    }

    #[test]
    fn keeps_a_file_it_cannot_read() {
        for broken in ["", "{ not json", r#"{ "theme": "mauve" }"#] {
            let folder = tempfile::tempdir().unwrap();
            let path = folder.path().join("settings.json");
            fs::write(&path, broken).unwrap();

            let file = SettingsFile::open(path.clone());
            assert_eq!(file.get().settings, Settings::default(), "{broken:?}");
            assert!(file.get().problem.is_some(), "{broken:?}");
            file.save(dark()).unwrap();

            let kept = fs::read_dir(folder.path())
                .unwrap()
                .map(|entry| entry.unwrap().path())
                .find(|entry| *entry != path)
                .expect("the old file is still there");
            assert_eq!(fs::read_to_string(kept).unwrap(), broken);
        }
    }

    #[cfg(unix)]
    #[test]
    fn never_replaces_a_file_it_can_neither_read_nor_move() {
        use std::os::unix::fs::PermissionsExt;

        let folder = tempfile::tempdir().unwrap();
        let path = folder.path().join("settings.json");
        fs::write(&path, "{ not json").unwrap();
        fs::set_permissions(folder.path(), fs::Permissions::from_mode(0o500)).unwrap();

        let file = SettingsFile::open(path.clone());
        // Even once the folder can be written to again
        fs::set_permissions(folder.path(), fs::Permissions::from_mode(0o700)).unwrap();
        assert!(file.save(dark()).is_err());
        assert_eq!(fs::read_to_string(path).unwrap(), "{ not json");
    }
}
