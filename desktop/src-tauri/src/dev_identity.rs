//! Keeps debug builds apart from the installed app. `bun run tauri:dev` gives them
//! their own name and identifier (tauri.dev.conf.json), and everything Tauri keys
//! to the identifier follows: app data, settings and logs.

use std::{env, process};

use tauri::{App, Manager};

use crate::main_window;

/// Stops a debug build that would run as the installed app, before it touches any
/// data. Plain `tauri dev` and `tauri build --debug` both make one.
pub fn exit_unless_dev(identifier: &str) {
    if !is_dev(identifier) {
        eprintln!(
            "This debug build has the identifier {identifier}, which would share data with \
             the installed app. Start it with `bun run tauri:dev`."
        );
        process::exit(1);
    }
}

/// Whether an identifier's last part marks a dev build: `dev`, or `dev` and a number.
fn is_dev(identifier: &str) -> bool {
    identifier
        .rsplit('.')
        .next()
        .and_then(|last| last.strip_prefix("dev"))
        .is_some_and(|number| number.chars().all(|c| c.is_ascii_digit()))
}

/// Says in the window's title that this is a dev build, and which branch it's on.
pub fn set_title(app: &App) -> tauri::Result<()> {
    let title = env::var("KITCHENSINK_DEV_TITLE").unwrap_or_else(|_| "Kitchen Sink (Dev)".into());
    match app.get_webview_window(main_window::LABEL) {
        Some(window) => window.set_title(&title),
        None => Ok(()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_dev_identifiers_count_as_dev() {
        assert!(is_dev("is.danny.kitchensink.desktop.dev"));
        assert!(is_dev("is.danny.kitchensink.desktop.dev2"));
        assert!(!is_dev("is.danny.kitchensink.desktop"));
        assert!(!is_dev("is.danny.kitchensink.developer"));
    }
}
