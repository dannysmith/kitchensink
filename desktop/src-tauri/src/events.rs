//! What Rust tells the front end, typed on both sides. Each is listed in `bindings.rs`,
//! and the front end listens with `events` from `@/lib/bindings`.

use serde::{Deserialize, Serialize};
use specta::Type;
use tauri_specta::Event;

use crate::settings::Settings;

/// The settings changed. Sent to every window but the one that changed them.
#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct SettingsChanged(pub Settings);

/// The dishes changed, so any list of them has to be read again. Sent to every window.
#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct DishesChanged;

/// The user asked to quit. The main window finishes what it's doing, and answers with
/// the `answer_quit` command.
#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct QuitRequested;

/// A message for the main window to show in its corner. It's for something that
/// happens by itself. A command that fails returns an error, and its caller says so.
#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct ShowToast {
    pub kind: ToastKind,
    pub message: String,
    pub description: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub enum ToastKind {
    Info,
    Success,
    Warning,
    Error,
}
