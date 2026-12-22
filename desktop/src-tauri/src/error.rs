//! What a command returns when it fails.

use std::io;

use serde::Serialize;
use specta::Type;

/// Reaches the front end as it is, and its message may be shown to the user. A command
/// returns `Result<_, AppError>`, and `?` turns the errors below into one, with the
/// error's own message. Where that wouldn't mean much to the user, write one that does.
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
    /// A file or folder couldn't be read or written
    Files,
    /// What was asked for can't be done, such as adding a dish with no text
    Invalid,
    /// A server couldn't be reached, or turned the request down
    Network,
    /// Nothing the user did, and nothing they can put right
    Unexpected,
}

impl From<io::Error> for AppError {
    fn from(error: io::Error) -> Self {
        Self {
            kind: ErrorKind::Files,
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
