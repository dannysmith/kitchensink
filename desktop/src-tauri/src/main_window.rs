//! The main window: how it's made on each platform, and what showing and closing it mean.

use std::{
    sync::atomic::{AtomicBool, Ordering},
    thread,
    time::Duration,
};

use tauri::{
    App, AppHandle, Manager, RunEvent, WebviewWindow, WebviewWindowBuilder, WindowEvent,
    webview::NewWindowResponse,
};

use crate::{links, window_state};

pub const LABEL: &str = "main";

/// Whether it's been shown since the app started
static SHOWN: AtomicBool = AtomicBool::new(false);

/// Makes the window, hidden. `tauri.conf.json` has what's the same on every platform,
/// and the rest is here, because a platform's own config file would have to repeat it all.
pub fn create(app: &App) -> tauri::Result<()> {
    let config = app
        .config()
        .app
        .windows
        .iter()
        .find(|window| window.label == LABEL)
        .expect("tauri.conf.json has the main window");
    let (navigating, opening) = (app.handle().clone(), app.handle().clone());

    let builder = WebviewWindowBuilder::from_config(app, config)?
        .on_navigation(move |url| links::follow(&navigating, url))
        .on_new_window(move |url, _| {
            links::open_outside(&opening, &url);
            NewWindowResponse::Deny
        })
        // Reload, find and print, which are a browser's. Only Windows has them
        .browser_accelerator_keys(false);

    // macOS draws the traffic lights over our title bar, and its material shows through
    // whatever the page leaves see-through
    #[cfg(target_os = "macos")]
    let builder = {
        use tauri::{
            LogicalPosition, TitleBarStyle,
            window::{Effect, EffectsBuilder},
        };
        builder
            .title_bar_style(TitleBarStyle::Overlay)
            .hidden_title(true)
            .traffic_light_position(LogicalPosition::new(14.0, 21.0))
            .allow_link_preview(false)
            .transparent(true)
            .effects(EffectsBuilder::new().effect(Effect::Sidebar).build())
    };
    // Windows has nothing like that, so the page draws the whole title bar. Linux keeps
    // its own, with ours underneath as a toolbar
    #[cfg(windows)]
    let builder = builder.decorations(false);

    let window = builder.build()?;
    window_state::restore(&window);
    #[cfg(target_os = "macos")]
    hide_after_full_screen(&window)?;

    // The page shows the window once it has something in it. If that goes wrong, an
    // empty window is better than none
    thread::spawn(move || {
        thread::sleep(Duration::from_secs(5));
        if !SHOWN.load(Ordering::Relaxed) {
            log::warn!("The page hasn't shown its window, so showing it anyway");
            let _ = show_first_time(&window);
        }
    });
    Ok(())
}

/// Shows the window as the app starts. After that it does nothing, so reloading the page
/// doesn't bring back a window the user has closed.
pub fn show_first_time(window: &WebviewWindow) -> tauri::Result<()> {
    if SHOWN.swap(true, Ordering::Relaxed) {
        return Ok(());
    }
    window.show()?;
    window.set_focus()?;
    window_state::restore_shape(window);
    Ok(())
}

/// Brings the window to the front, wherever it's gone.
pub fn bring_back(app: &AppHandle) {
    #[cfg(target_os = "macos")]
    HIDE_AFTER_FULL_SCREEN.store(false, Ordering::Relaxed);
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

pub fn on_event(app: &AppHandle, event: &RunEvent) {
    match event {
        RunEvent::WindowEvent { label, event, .. } if label == LABEL => {
            let Some(window) = app.get_webview_window(LABEL) else {
                return;
            };
            match event {
                WindowEvent::CloseRequested { api, .. } => {
                    api.prevent_close();
                    close(app, window);
                }
                // Until it's shown, this is only its own state being put back
                WindowEvent::Moved(_) | WindowEvent::Resized(_)
                    if SHOWN.load(Ordering::Relaxed) =>
                {
                    window_state::track(&window);
                }
                _ => {}
            }
        }
        // The Dock icon was clicked
        #[cfg(target_os = "macos")]
        RunEvent::Reopen {
            has_visible_windows: false,
            ..
        } => bring_back(app),
        // Not ExitRequested, which ⌘Q doesn't send
        RunEvent::Exit => window_state::save(app),
        _ => {}
    }
}

/// On a Mac, closing the window leaves the app running, and the Dock brings it back.
#[cfg(target_os = "macos")]
fn close(app: &AppHandle, window: WebviewWindow) {
    if window.is_fullscreen().unwrap_or(false) {
        // Hiding it now would leave the screen it filled behind, empty
        HIDE_AFTER_FULL_SCREEN.store(true, Ordering::Relaxed);
        let _ = window.set_fullscreen(false);
    } else {
        window_state::save(app);
        let _ = window.hide();
    }
}

/// Whether the window was closed while full screen, and is to be hidden once it's left
#[cfg(target_os = "macos")]
static HIDE_AFTER_FULL_SCREEN: AtomicBool = AtomicBool::new(false);

/// Hides the window when it's finished leaving full screen, if it was being closed.
/// `is_fullscreen` is no help, because it's false as soon as the window starts to leave,
/// and macOS ignores hiding one that's on its way.
#[cfg(target_os = "macos")]
fn hide_after_full_screen(window: &WebviewWindow) -> tauri::Result<()> {
    use block2::RcBlock;
    use dispatch2::DispatchQueue;
    use objc2::runtime::AnyObject;
    use objc2_app_kit::NSWindowDidExitFullScreenNotification;
    use objc2_foundation::NSNotificationCenter;

    let ns_window = window.ns_window()?.cast::<AnyObject>();
    let window = window.clone();
    let left = RcBlock::new(move |_| {
        if HIDE_AFTER_FULL_SCREEN.swap(false, Ordering::Relaxed) {
            let window = window.clone();
            // Once everything else that's been told has dealt with it
            DispatchQueue::main().exec_async(move || {
                // Only now, or the window would be full screen the next time
                window_state::track(&window);
                window_state::save(window.app_handle());
                let _ = window.hide();
            });
        }
    });
    // SAFETY: it's this window's own pointer, and with no queue the block runs on the main
    // thread, where AppKit sends this. The centre keeps the block, for as long as the app runs
    unsafe {
        NSNotificationCenter::defaultCenter().addObserverForName_object_queue_usingBlock(
            Some(NSWindowDidExitFullScreenNotification),
            ns_window.as_ref(),
            None,
            &left,
        );
    }
    Ok(())
}

/// Elsewhere it quits the app, which has to finish its work first.
#[cfg(not(target_os = "macos"))]
fn close(app: &AppHandle, _window: WebviewWindow) {
    crate::quit::request(app, crate::quit::AskedBy::Us);
}
