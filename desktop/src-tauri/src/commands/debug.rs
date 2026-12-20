//! Commands that go wrong on purpose, to see what the app does about it. Dev builds only.

use std::thread;

use crate::error::{AppError, ErrorKind};

#[tauri::command]
pub fn debug_fail() -> Result<(), AppError> {
    Err(AppError {
        kind: ErrorKind::Unexpected,
        message: "This command fails on purpose".into(),
    })
}

/// Panics on a thread of its own, which a dev build survives. A release build
/// doesn't survive any panic.
#[tauri::command]
pub fn debug_panic() {
    thread::spawn(|| panic!("This panic is on purpose"));
}
