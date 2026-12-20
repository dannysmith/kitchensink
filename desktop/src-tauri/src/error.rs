//! What a command returns when it fails.

use std::io;

use serde::Serialize;
use specta::Type;

/// Reaches the front end as it is, so the message is one the user can read. A
/// command returns `Result<_, AppError>`, and `?` turns the errors below into one.
#[derive(Debug, Serialize, Type)]
pub struct AppError {
    pub kind: ErrorKind,
    pub message: String,
}

/// What went wrong, for a front end that does something different about each. Add a
/// kind when something needs to tell it apart.
#[derive(Debug, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub enum ErrorKind {
    /// Something outside the app couldn't be opened
    CouldNotOpen,
    /// Something couldn't be written to disk
    CouldNotSave,
    /// Nothing the user did, and nothing they can put right
    Unexpected,
}

impl From<io::Error> for AppError {
    fn from(error: io::Error) -> Self {
        Self {
            kind: ErrorKind::CouldNotSave,
            message: error.to_string(),
        }
    }
}

impl From<tauri::Error> for AppError {
    fn from(error: tauri::Error) -> Self {
        Self {
            kind: ErrorKind::Unexpected,
            message: error.to_string(),
        }
    }
}

impl From<tauri_plugin_opener::Error> for AppError {
    fn from(error: tauri_plugin_opener::Error) -> Self {
        Self {
            kind: ErrorKind::CouldNotOpen,
            message: error.to_string(),
        }
    }
}
