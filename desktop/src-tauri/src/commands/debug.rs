//! Commands that go wrong on purpose, to see what the app does about it. Dev builds only.

use std::thread;

use tauri::{AppHandle, Manager};
use tauri_specta::Event;

use crate::{
    error::{AppError, ErrorKind},
    events::{ShowToast, ToastKind},
    main_window,
};

#[tauri::command]
pub fn debug_fail() -> Result<(), AppError> {
    Err(AppError {
        kind: ErrorKind::Unexpected,
        message: "This command fails on purpose".into(),
    })
}

/// Gives the main window the frame it has on another platform, as nearly as a Mac can
#[tauri::command]
pub fn debug_look_like(app: AppHandle, platform: &str) -> Result<(), AppError> {
    // Only the main window. Changing the quick pane's frame crashes the app
    let Some(window) = app.get_webview_window(main_window::LABEL) else {
        return Ok(());
    };
    #[cfg(target_os = "macos")]
    {
        use tauri::TitleBarStyle;

        window.set_decorations(platform != "windows")?;
        window.set_title_bar_style(match platform {
            "linux" => TitleBarStyle::Visible,
            _ => TitleBarStyle::Overlay,
        })?;
    }
    #[cfg(not(target_os = "macos"))]
    let _ = (window, platform);
    Ok(())
}

/// Panics on a thread of its own, which a dev build survives. A release build
/// doesn't survive any panic.
#[tauri::command]
pub fn debug_panic() {
    thread::spawn(|| panic!("This panic is on purpose"));
}

/// Shows a toast that nothing in the front end asked for.
#[tauri::command]
pub fn debug_toast(app: AppHandle) -> Result<(), AppError> {
    ShowToast {
        kind: ToastKind::Success,
        message: "Hello from Rust".into(),
        description: Some("It can say something without being asked".into()),
    }
    .emit_to(&app, main_window::LABEL)?;
    Ok(())
}
