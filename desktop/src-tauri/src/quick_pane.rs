//! The quick pane: a small window that opens over whatever the user's doing, from a
//! shortcut that works in any app. It's made hidden as the app starts, and shown and
//! hidden after that, which is quicker than making it each time.
//!
//! On macOS it's a panel, which can open over an app that's full screen without bringing
//! Kitchen Sink forward. Elsewhere it's a window that stays on top.
//!
//! What a panel needs, and what crashes one:
//!
//! - **It opens over full screen** only with all four of: a status level, a non-activating
//!   style, and `full_screen_auxiliary` and `can_join_all_spaces`. A window that activates
//!   its app takes a full-screen app out of its space.
//! - **Hiding it resigns key first,** or macOS makes the main window key, and switches to
//!   its space.
//! - **Closing the main window hides that window, never the app.** Showing a panel while
//!   the app is hidden brings back every window.
//! - **It isn't a window in every way.** Some of a window's calls crash on it, such as
//!   asking whether it's maximised or changing its frame. Tauri's window-state plugin asks
//!   every window whether it's maximised, so ours only looks at the main window.
//! - **It's hidden, and the shortcut let go, as the app quits.** Otherwise it crashes.
//! - **Everything done to it is done on the main thread.** A call from another crashes,
//!   and an `async` command runs on another, so one that shows or hides it can't be.

use std::sync::Mutex;

#[cfg(target_os = "macos")]
use tauri::LogicalPosition;
#[cfg(not(target_os = "macos"))]
use tauri::PhysicalPosition;
use tauri::{
    AppHandle, Manager, Position, RunEvent, WebviewUrl, WebviewWindowBuilder, WindowEvent, Wry,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

#[cfg(target_os = "macos")]
use crate::window_state::Area;
use crate::{
    error::{AppError, ErrorKind},
    links,
    settings::QuickPaneSettings,
};

pub const LABEL: &str = "quick-pane";

/// The card, with room round it for its shadow
const WIDTH: f64 = 600.0;
const HEIGHT: f64 = 150.0;

/// A dev build has a shortcut of its own, so it can run next to the installed app.
/// They're written as the front end writes them, and `accelerator` converts them.
pub const DEFAULT_SHORTCUT: &str = if cfg!(debug_assertions) {
    "Mod+Alt+Shift+K"
} else {
    "Mod+Alt+K"
};

#[cfg(target_os = "macos")]
tauri_nspanel::tauri_panel! {
    panel!(QuickPanePanel {
        config: {
            can_become_key_window: true,
            is_floating_panel: true
        }
    })
}

/// What the pane has, whether it's a panel or a window.
fn window_basics(
    builder: WebviewWindowBuilder<'_, Wry, AppHandle>,
    app: AppHandle,
) -> WebviewWindowBuilder<'_, Wry, AppHandle> {
    links::keep_in_app(builder, &app)
        .title("Quick Pane")
        .decorations(false)
        .transparent(true)
        .resizable(false)
        .skip_taskbar(true)
        .visible(false)
}

/// Makes the pane, hidden. Call it from `setup`: a panel has to be made on the main thread.
#[cfg(target_os = "macos")]
pub fn create(app: &AppHandle) -> tauri::Result<()> {
    use tauri::{LogicalSize, Size};
    use tauri_nspanel::{CollectionBehavior, PanelBuilder, PanelLevel, StyleMask};

    let handle = app.clone();
    let panel = PanelBuilder::<_, QuickPanePanel>::new(app, LABEL)
        .url(WebviewUrl::App("quick-pane.html".into()))
        .size(Size::Logical(LogicalSize::new(WIDTH, HEIGHT)))
        // Above apps that are full screen, and in every space
        .level(PanelLevel::Status)
        .collection_behavior(
            CollectionBehavior::new()
                .full_screen_auxiliary()
                .can_join_all_spaces(),
        )
        // It can take keys without making Kitchen Sink the active app
        .style_mask(StyleMask::empty().nonactivating_panel())
        .transparent(true)
        // The card draws its own
        .has_shadow(false)
        .hides_on_deactivate(false)
        .with_window(move |window| window_basics(window, handle))
        .build()?;
    panel.hide();
    Ok(())
}

#[cfg(not(target_os = "macos"))]
pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let builder = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App("quick-pane.html".into()))
        .inner_size(WIDTH, HEIGHT)
        .always_on_top(true)
        .browser_accelerator_keys(false);
    window_basics(builder, app.clone()).build()?;
    Ok(())
}

/// Shows the pane if it's hidden, and hides it if it isn't.
pub fn toggle(app: &AppHandle) {
    let shown = app
        .get_webview_window(LABEL)
        .and_then(|window| window.is_visible().ok());
    if shown == Some(true) {
        hide(app);
    } else {
        show(app);
    }
}

/// Shows it near the top of the display the mouse is on, ready to type in.
pub fn show(app: &AppHandle) {
    let Some(window) = app.get_webview_window(LABEL) else {
        return;
    };
    if let Some(position) = where_to_show(app) {
        let _ = window.set_position(position);
    }

    #[cfg(target_os = "macos")]
    {
        use tauri_nspanel::ManagerExt;
        if let Ok(panel) = app.get_webview_panel(LABEL) {
            panel.show_and_make_key();
        }
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = window.show();
        let _ = window.set_focus();
    }
}

pub fn hide(app: &AppHandle) {
    #[cfg(target_os = "macos")]
    {
        use tauri_nspanel::ManagerExt;
        // Resigning key loses focus, which would hide it again
        if let Ok(panel) = app.get_webview_panel(LABEL)
            && panel.is_visible()
        {
            // First, or macOS makes the main window key, and switches to its space
            panel.resign_key_window();
            panel.hide();
        }
    }
    #[cfg(not(target_os = "macos"))]
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.hide();
    }
}

/// A fifth of the way down the display the mouse is on, in the middle. A Mac measures
/// where displays are in points, but gives the mouse in pixels at the main display's
/// scale, so it's worked out in points there.
#[cfg(target_os = "macos")]
fn where_to_show(app: &AppHandle) -> Option<Position> {
    let main = app.primary_monitor().ok().flatten()?;
    let mouse = app
        .cursor_position()
        .ok()?
        .to_logical::<f64>(main.scale_factor());
    let displays = app.available_monitors().ok()?;
    let display = displays
        .iter()
        .map(Area::of)
        .find(|display| display.contains(mouse.x, mouse.y))
        .unwrap_or_else(|| Area::of(&main));
    Some(Position::Logical(LogicalPosition::new(
        display.x + (display.width - WIDTH) / 2.0,
        display.y + display.height / 5.0,
    )))
}

/// Elsewhere, displays and the mouse are all measured in pixels.
#[cfg(not(target_os = "macos"))]
fn where_to_show(app: &AppHandle) -> Option<Position> {
    let mouse = app.cursor_position().ok()?;
    let display = app
        .monitor_from_point(mouse.x, mouse.y)
        .ok()
        .flatten()
        .or_else(|| app.primary_monitor().ok().flatten())?;
    let (at, size, scale) = (display.position(), display.size(), display.scale_factor());
    let width = (WIDTH * scale) as i32;
    Some(Position::Physical(PhysicalPosition::new(
        at.x + (size.width as i32 - width) / 2,
        at.y + size.height as i32 / 5,
    )))
}

pub fn on_event(app: &AppHandle, event: &RunEvent) {
    match event {
        // Clicking anywhere else closes it, as it does a menu
        RunEvent::WindowEvent {
            label,
            event: WindowEvent::Focused(false),
            ..
        } if label == LABEL => hide(app),
        RunEvent::Exit => {
            hide(app);
            let _ = app.global_shortcut().unregister_all();
        }
        _ => {}
    }
}

/// The shortcut that's registered now, as an accelerator
static REGISTERED: Mutex<Option<String>> = Mutex::new(None);

/// Registers the shortcut the settings ask for, or none. If it can't be had, the last
/// one stays.
pub fn follow_settings(app: &AppHandle, settings: &QuickPaneSettings) -> Result<(), AppError> {
    let wanted = settings
        .enabled
        .then(|| accelerator(settings.shortcut.as_deref().unwrap_or(DEFAULT_SHORTCUT)));
    let mut registered = REGISTERED.lock().unwrap();
    if *registered == wanted {
        return Ok(());
    }

    let shortcuts = app.global_shortcut();
    if let Some(new) = &wanted {
        let registering = shortcuts.on_shortcut(new.as_str(), |app, _, event| {
            if event.state == ShortcutState::Pressed {
                toggle(app);
            }
        });
        if let Err(error) = registering {
            return Err(AppError {
                kind: ErrorKind::Invalid,
                message: format!("The shortcut couldn't be used: {error}"),
            });
        }
    }
    if let Some(old) = registered.take() {
        let _ = shortcuts.unregister(old.as_str());
    }
    *registered = wanted;
    Ok(())
}

/// A shortcut as the front end writes it, such as `Mod+Alt+K`, as the global shortcut
/// plugin wants it.
fn accelerator(shortcut: &str) -> String {
    let keys = shortcut.split('+').map(|key| match key {
        "Mod" => "CommandOrControl",
        "Meta" => "Super",
        key => key,
    });
    keys.collect::<Vec<_>>().join("+")
}

#[cfg(test)]
mod tests {
    use tauri_plugin_global_shortcut::Shortcut;

    use super::*;

    #[test]
    fn the_front_ends_shortcuts_are_ones_the_system_understands() {
        assert_eq!(accelerator("Mod+Alt+K"), "CommandOrControl+Alt+K");
        assert_eq!(accelerator("Control+Meta+Space"), "Control+Super+Space");
        for shortcut in [DEFAULT_SHORTCUT, "Mod+Alt+K", "Control+Meta+Space"] {
            assert!(
                accelerator(shortcut).parse::<Shortcut>().is_ok(),
                "{shortcut}"
            );
        }
    }
}
