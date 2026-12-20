//! Remembers the main window's size and position, and whether it was maximised or full
//! screen, in `window-state.json`.
//!
//! Size is kept in points, so the window is the same size on any display. Position is in
//! points on macOS, where every display shares one space measured in them, and in pixels
//! elsewhere, where they share one measured in those. tauri-plugin-window-state keeps
//! size in pixels, so a window saved on a Retina display comes back twice as big on an
//! ordinary one, and again each time.
//!
//! It's noted as the window moves, because by the time the app exits the window may have
//! gone, and written when the window closes and when the app exits.

use std::{fs, path::PathBuf, sync::Mutex};

use serde::{Deserialize, Serialize};
use tauri::{
    AppHandle, LogicalPosition, LogicalSize, Manager, Monitor, PhysicalPosition, WebviewWindow,
};

use crate::files::write_safely;

const IS_MAC: bool = cfg!(target_os = "macos");

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct WindowState {
    /// Of what's inside its frame, in points
    width: f64,
    height: f64,
    /// Its top left corner. Wayland doesn't say where a window is
    position: Option<(f64, f64)>,
    maximized: bool,
    full_screen: bool,
}

/// How the window was when last looked at
static LATEST: Mutex<Option<WindowState>> = Mutex::new(None);

/// Gives the window its size and position from last time. If that was on a display that
/// isn't there now, it stays in the middle of the main one.
pub fn restore(window: &WebviewWindow) {
    let Some(state) = path(window.app_handle())
        .and_then(|path| fs::read_to_string(path).ok())
        .and_then(|json| serde_json::from_str::<WindowState>(&json).ok())
    else {
        // So there's a size to go back to if it's maximised before it's moved
        track(window);
        return;
    };

    let displays = window.available_monitors().unwrap_or_default();
    let displays: Vec<Area> = displays.iter().map(Area::of).collect();
    // Position comes first. On Windows, moving to a display with another scale changes
    // the size, which is then put right
    if let Some((x, y)) = state.position.filter(|at| can_be_dragged(*at, &displays)) {
        let _ = if IS_MAC {
            window.set_position(LogicalPosition::new(x, y))
        } else {
            window.set_position(PhysicalPosition::new(x, y))
        };
    }
    let _ = window.set_size(LogicalSize::new(state.width, state.height));
    *LATEST.lock().unwrap() = Some(state);
}

/// Maximises the window or makes it full screen, if it was. It has to be showing.
pub fn restore_shape(window: &WebviewWindow) {
    let latest = *LATEST.lock().unwrap();
    if latest.is_some_and(|state| state.maximized) {
        let _ = window.maximize();
    }
    if latest.is_some_and(|state| state.full_screen) {
        let _ = window.set_fullscreen(true);
    }
}

/// Notes how the window is now.
pub fn track(window: &WebviewWindow) {
    // Not held while asking the window, which waits for the main thread when it's called
    // from another
    let latest = *LATEST.lock().unwrap();
    if let Some(state) = current(window, latest) {
        *LATEST.lock().unwrap() = Some(state);
    }
}

pub fn save(app: &AppHandle) {
    let Some(state) = *LATEST.lock().unwrap() else {
        return;
    };
    let Some(path) = path(app) else { return };
    let saved = serde_json::to_string_pretty(&state)
        .map_err(Into::into)
        .and_then(|json| write_safely(&path, &json));
    if let Err(error) = saved {
        log::warn!("Couldn't save the window's size and position: {error}");
    }
}

/// With what belongs to this computer, and not with the settings.
fn path(app: &AppHandle) -> Option<PathBuf> {
    let folder = app.path().app_local_data_dir().ok()?;
    Some(folder.join("window-state.json"))
}

/// While the window is maximised or full screen, its size and position stay as they were
/// before, to go back to. While it's minimised, nothing changes.
fn current(window: &WebviewWindow, before: Option<WindowState>) -> Option<WindowState> {
    if window.is_minimized().unwrap_or(false) {
        return before;
    }
    // On a Mac, a window that's been zoomed is only a big one
    let maximized = !IS_MAC && window.is_maximized().unwrap_or(false);
    let full_screen = window.is_fullscreen().unwrap_or(false);
    if maximized || full_screen {
        return before.map(|state| WindowState {
            maximized,
            full_screen,
            ..state
        });
    }

    let scale = window.scale_factor().ok()?;
    let size = window.inner_size().ok()?.to_logical::<f64>(scale);
    let position = window.outer_position().ok().map(|position| {
        if IS_MAC {
            let position = position.to_logical::<f64>(scale);
            (position.x, position.y)
        } else {
            (position.x.into(), position.y.into())
        }
    });
    Some(WindowState {
        width: size.width,
        height: size.height,
        position,
        maximized,
        full_screen,
    })
}

/// The part of the shared space a display covers, measured as positions are.
#[derive(Debug, Clone, Copy)]
pub(crate) struct Area {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

impl Area {
    pub fn of(monitor: &Monitor) -> Self {
        let scale = if IS_MAC { monitor.scale_factor() } else { 1.0 };
        let position = monitor.position().to_logical::<f64>(scale);
        let size = monitor.size().to_logical::<f64>(scale);
        Self {
            x: position.x,
            y: position.y,
            width: size.width,
            height: size.height,
        }
    }

    pub fn contains(&self, x: f64, y: f64) -> bool {
        (self.x..self.x + self.width).contains(&x) && (self.y..self.y + self.height).contains(&y)
    }
}

/// Whether a window at a position would have enough of its title bar on a display.
fn can_be_dragged((x, y): (f64, f64), displays: &[Area]) -> bool {
    let (x, y) = (x + 40.0, y + 10.0);
    displays.iter().any(|display| display.contains(x, y))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn goes_back_only_to_a_display_that_is_there() {
        let laptop = Area {
            x: 0.0,
            y: 0.0,
            width: 1512.0,
            height: 982.0,
        };
        let on_its_left = Area {
            x: -1920.0,
            y: 0.0,
            width: 1920.0,
            height: 1080.0,
        };
        let both = [laptop, on_its_left];

        assert!(can_be_dragged((100.0, 50.0), &both));
        assert!(can_be_dragged((-1800.0, 50.0), &both));
        assert!(!can_be_dragged((-1800.0, 50.0), &[laptop]));
        // Its title bar is above the top
        assert!(!can_be_dragged((100.0, -200.0), &both));
    }
}
