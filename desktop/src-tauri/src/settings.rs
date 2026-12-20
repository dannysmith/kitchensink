//! The app's settings. Rust holds them and keeps them in a file, and every window has
//! a copy (`src/stores/settingsStore.ts`).

use std::{
    fs, io,
    path::{Path, PathBuf},
    sync::Mutex,
    time::{SystemTime, UNIX_EPOCH},
};

use serde::{Deserialize, Serialize};
use serde_json::Value;
use specta::Type;
use tauri::AppHandle;

use crate::{
    error::{AppError, ErrorKind},
    files::write_safely,
    quick_pane,
};

/// Every setting, and its default. To add one, add a field, and its value to `default`.
/// A file from before it was added gets the default.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    pub theme: Theme,
    pub quick_pane: QuickPaneSettings,
    pub examples: Examples,
}

// Written out, so that every default is in one place
#[allow(clippy::derivable_impls)]
impl Default for Settings {
    fn default() -> Self {
        Self {
            theme: Theme::System,
            quick_pane: QuickPaneSettings::default(),
            examples: Examples::default(),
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

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct QuickPaneSettings {
    /// Whether its shortcut works
    pub enabled: bool,
    /// As the front end writes it, such as `Mod+Alt+K`. Without one, it's
    /// `quick_pane::DEFAULT_SHORTCUT`, which a dev build has its own of
    pub shortcut: Option<String>,
}

impl Default for QuickPaneSettings {
    fn default() -> Self {
        Self {
            enabled: true,
            shortcut: None,
        }
    }
}

/// Settings that do nothing. There's one for each kind of control, to show how it's done.
/// In a real app, take them out, with `ExampleSettings.tsx`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct Examples {
    pub rinse_first: bool,
    pub water: Water,
    pub sink_name: String,
    pub plates: u32,
    pub days: Vec<Day>,
    /// The folder's path, or none if one hasn't been chosen
    pub cupboard: Option<String>,
}

impl Default for Examples {
    fn default() -> Self {
        Self {
            rinse_first: true,
            water: Water::Hot,
            sink_name: "Kitchen".into(),
            plates: 12,
            days: vec![Day::Saturday, Day::Sunday],
            cupboard: None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub enum Water {
    Cold,
    Warm,
    Hot,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub enum Day {
    Monday,
    Tuesday,
    Wednesday,
    Thursday,
    Friday,
    Saturday,
    Sunday,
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

    /// The folder it's in, which may not be there until something's been saved
    pub fn folder(&self) -> &Path {
        self.path.parent().expect("a file is in a folder")
    }

    pub fn save(&self, settings: Settings) -> Result<(), AppError> {
        if !self.can_save {
            return Err(AppError {
                kind: ErrorKind::Files,
                message: format!("{} can't be read or moved", self.path.display()),
            });
        }
        // Held until the file's written, so two windows can't save at once
        let mut loaded = self.loaded.lock().unwrap();
        let json = serde_json::to_string_pretty(&settings).map_err(io::Error::from)?;
        write_safely(&self.path, &json)?;
        loaded.settings = settings;
        // Told once is enough, now there are new ones
        loaded.problem = None;
        Ok(())
    }
}

fn read(path: &Path) -> io::Result<Settings> {
    match fs::read_to_string(path) {
        Ok(json) => Ok(with_defaults(serde_json::from_str(&json)?)?),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(Settings::default()),
        Err(error) => Err(error),
    }
}

/// Settings with a file's values in place of the defaults. Any it lacks keep theirs.
///
/// `#[serde(default)]` does the same, but makes every setting optional in the TypeScript.
fn with_defaults(file: Value) -> serde_json::Result<Settings> {
    let mut settings = serde_json::to_value(Settings::default())?;
    put_over(&mut settings, file);
    serde_json::from_value(settings)
}

fn put_over(below: &mut Value, above: Value) {
    match (below, above) {
        (Value::Object(below), Value::Object(above)) => {
            for (name, value) in above {
                put_over(below.entry(name).or_insert(Value::Null), value);
            }
        }
        (below, above) => *below = above,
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

/// Makes the app follow its settings. Called as it starts, and before a change is saved,
/// so that one it can't follow isn't. Given the settings it followed `before`, it leaves
/// what hasn't changed: a shortcut it couldn't have then would fail every save.
pub fn apply(
    app: &AppHandle,
    settings: &Settings,
    before: Option<&Settings>,
) -> Result<(), AppError> {
    // For every window, menu and dialog. `None` follows the system
    app.set_theme(match settings.theme {
        Theme::System => None,
        Theme::Light => Some(tauri::Theme::Light),
        Theme::Dark => Some(tauri::Theme::Dark),
    });
    if before.is_some_and(|before| before.quick_pane == settings.quick_pane) {
        return Ok(());
    }
    quick_pane::follow_settings(app, &settings.quick_pane)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dark() -> Settings {
        Settings {
            theme: Theme::Dark,
            ..Settings::default()
        }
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
        fs::write(
            &path,
            r#"{ "somethingOld": true, "examples": { "plates": 3 } }"#,
        )
        .unwrap();

        let loaded = SettingsFile::open(path).get();
        let mut expected = Settings::default();
        expected.examples.plates = 3;
        assert_eq!(loaded.settings, expected);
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
