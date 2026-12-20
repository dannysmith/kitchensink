//! Quitting waits for the page to finish what it's doing, such as a save.
//!
//! However the user quits, `request` sends the page a `QuitRequested` event. It finishes,
//! and answers with the `answer_quit` command. If there's no answer, the app quits
//! anyway, because not being able to quit is worse than losing a change.
//!
//! On macOS, ⌘Q, Quit in the Dock, logging out and shutting down all send the app
//! `terminate:`. Tauri doesn't pass that on (tauri#9198) and tao, which it's built on,
//! doesn't handle it, so `hook_into_macos` adds the method that does to tao's delegate.
//! macOS then waits for a reply.
//!
//! **Never send `terminate:` or reply to it from inside one of tao's callbacks,** which
//! are menu events, commands and `run_on_main_thread`. tao does nothing else until its
//! callback returns, and macOS is waiting inside it, so the app hangs. Replies go through
//! the main dispatch queue, which runs after the callback.

use std::{
    process,
    sync::{
        Mutex,
        atomic::{AtomicU32, Ordering},
    },
    thread,
    time::Duration,
};

use tauri::AppHandle;
use tauri_specta::Event;

use crate::{events::QuitRequested, main_window};

/// How long the page has to answer
const PATIENCE: Duration = Duration::from_secs(5);
/// How long quitting should take after that
const GRACE: Duration = Duration::from_secs(3);

/// Who's waiting to hear whether the app will quit
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum AskedBy {
    /// It asked the app whether it may be quit, and does the quitting once it's told
    #[cfg(target_os = "macos")]
    MacOs,
    /// Our own code, such as a command, or closing the window on Windows
    Us,
}

/// The request that hasn't been answered yet, with a number to tell it from later ones
static WAITING: Mutex<Option<(u32, AskedBy)>> = Mutex::new(None);
static COUNT: AtomicU32 = AtomicU32::new(0);

/// Asks the page to finish, and then quits. Asking again while it's finishing does
/// nothing, except that if macOS asks, the answer goes to it, as it's waiting for one.
pub fn request(app: &AppHandle, asked_by: AskedBy) {
    let number = COUNT.fetch_add(1, Ordering::Relaxed);
    {
        let mut waiting = WAITING.lock().unwrap();
        if let Some((_, by)) = waiting.as_mut() {
            if *by == AskedBy::Us {
                *by = asked_by;
            }
            return;
        }
        *waiting = Some((number, asked_by));
    }
    let _ = QuitRequested.emit_to(app, main_window::LABEL);

    let app = app.clone();
    thread::spawn(move || {
        thread::sleep(PATIENCE);
        let asked_by = {
            let mut waiting = WAITING.lock().unwrap();
            match *waiting {
                Some((waiting_for, by)) if waiting_for == number => {
                    *waiting = None;
                    by
                }
                _ => return,
            }
        };
        log::warn!("The page didn't answer, so quitting anyway");
        finish(&app, true, asked_by);

        // If it's still running after this, the main thread is stuck
        thread::sleep(GRACE);
        log::error!("Quitting didn't work, so ending the process");
        log::logger().flush();
        process::exit(0);
    });
}

/// The page's answer: whether to quit. It can also quit without having been asked.
pub fn answer(app: &AppHandle, quit: bool) {
    let waiting = WAITING.lock().unwrap().take();
    finish(app, quit, waiting.map_or(AskedBy::Us, |(_, by)| by));
    if !quit {
        // The page is about to say why, and the window may be hidden
        main_window::bring_back(app);
    }
}

fn finish(app: &AppHandle, quit: bool, asked_by: AskedBy) {
    match asked_by {
        #[cfg(target_os = "macos")]
        AskedBy::MacOs => dispatch2::DispatchQueue::main().exec_async(move || {
            let main_thread =
                objc2::MainThreadMarker::new().expect("the main queue is on the main thread");
            objc2_app_kit::NSApplication::sharedApplication(main_thread)
                .replyToApplicationShouldTerminate(quit);
        }),
        AskedBy::Us if quit => app.exit(0),
        AskedBy::Us => {}
    }
}

/// Has macOS ask before it quits the app. Call it from `setup`, on the main thread, once
/// tao has set its delegate.
#[cfg(target_os = "macos")]
pub fn hook_into_macos(app: &AppHandle) {
    use std::{mem, sync::OnceLock};

    use objc2::{
        Encode, MainThreadMarker, ffi,
        runtime::{AnyClass, AnyObject, Imp, Sel},
        sel,
    };
    use objc2_app_kit::{NSApplication, NSApplicationTerminateReply};

    static APP: OnceLock<AppHandle> = OnceLock::new();

    extern "C-unwind" fn should_terminate(
        _this: &AnyObject,
        _selector: Sel,
        _sender: *mut AnyObject,
    ) -> NSApplicationTerminateReply {
        let Some(app) = APP.get() else {
            return NSApplicationTerminateReply::TerminateNow;
        };
        request(app, AskedBy::MacOs);
        NSApplicationTerminateReply::TerminateLater
    }

    let _ = APP.set(app.clone());
    let main_thread = MainThreadMarker::new().expect("setup is on the main thread");
    let ns_app = NSApplication::sharedApplication(main_thread);
    let Some(delegate) = ns_app.delegate() else {
        log::warn!("There's no app delegate, so quitting won't wait for anything");
        return;
    };

    let class: *const AnyClass = AsRef::<AnyObject>::as_ref(&*delegate).class();
    // What it returns, then itself, the selector and the sender
    let types = format!("{}@:@\0", NSApplicationTerminateReply::ENCODING);
    // SAFETY: the function has the signature that `types` describes, and that AppKit
    // calls this method with
    let added = unsafe {
        let method = mem::transmute::<
            extern "C-unwind" fn(&AnyObject, Sel, *mut AnyObject) -> NSApplicationTerminateReply,
            Imp,
        >(should_terminate);
        ffi::class_addMethod(
            class.cast_mut(),
            sel!(applicationShouldTerminate:),
            method,
            types.as_ptr().cast(),
        )
        .as_bool()
    };
    if added {
        // NSApplication remembers which methods its delegate has, so it has to look again
        ns_app.setDelegate(Some(&*delegate));
    } else {
        log::warn!("tao handles applicationShouldTerminate itself now, so this hook can go");
    }
}
