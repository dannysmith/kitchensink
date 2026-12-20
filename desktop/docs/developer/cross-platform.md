# Cross-platform

The app is developed on a Mac, and has to behave like a native app on Windows and Linux too.

|                        | macOS                                                    | Windows                                     | Linux                                  |
| ---------------------- | -------------------------------------------------------- | ------------------------------------------- | -------------------------------------- |
| **Title bar**          | Ours, with the system's traffic lights drawn over it     | Ours, with window controls that we draw     | The system's, with ours as a toolbar   |
| **Menu**               | The menu bar                                             | In the title bar                            | Native, above the toolbar              |
| **Closing the window** | Hides it. The Dock icon brings it back                   | Quits                                       | Quits                                  |
| **The quick pane**     | A panel, which opens over apps that are full screen      | A window that stays on top                  | The same, but no shortcut on Wayland   |
| **Webview**            | WebKit, as up to date as the Mac's Safari                | WebView2, which is Chromium                 | WebKitGTK, from the system             |

## Where the differences are

- **The window itself** is made in `src-tauri/src/main_window.rs`. `tauri.conf.json` has what's the same everywhere, such as its size, and each platform's frame is a few lines of Rust. Tauri can also have a config file for each platform, but every one would have to repeat the whole window.
- **The front end** asks `PLATFORM` from `@/lib/platform`. There's one `TitleBar`, and it adds what each platform needs.
- **The menus** are in `src/config/menu.ts`, one for each.

## Seeing the others on a Mac

In a dev build, the palette has **Look Like Windows** and **Look Like Linux** under Developer. They change the title bar, the menu in it, how shortcuts are written, and the window's frame. It lasts until **Look Like macOS**, even if the app restarts.

It's still WebKit drawing it, and the menu bar is still the Mac's. Only CI runs the real thing: it builds for Windows and Linux, and starts the Windows build.

## macOS's material

The window is see-through on a Mac, with a material behind it. The title bar is the background colour at `--title-bar-strength`, so some of the material comes through. Everything else has its own background. Anything new that fills the window needs `bg-background`, or it'll be see-through too. A picture taken by `bun run app shot` can't show the material, so it puts the background colour there.

## Closing and quitting

**On a Mac, closing the window only hides it.** A full-screen window leaves full screen first, because hiding it would leave the screen it filled empty.

**Quitting waits for the page,** however the user does it:

1. Rust sends the page a `QuitRequested` event.
2. The page calls everything registered with `beforeQuit`, from `@/lib/before-quit`.
3. It tells Rust to quit. If something failed, the app stays open and says why, with a button to quit anyway.

If the page doesn't answer in five seconds, the app quits without it.

**Only the main window is asked.** `beforeQuit` does nothing in any other window, so work that could be lost has to be saved from the main one.

Register anything that could be lost, and take it off when it's done or its component goes. `useDraft` is the one to copy.

`quit.rs` has how this is done on macOS, and the one way it can hang. Read it before changing anything about quitting.

**Put anything that has to happen as the app ends in `RunEvent::Exit`.** ⌘Q doesn't send `ExitRequested`.

## What would give away that it's a web page

| What a web page does                         | What stops it                                                             |
| -------------------------------------------- | ------------------------------------------------------------------------- |
| Follows a link, or a dropped file            | `links.rs`. The window only goes to the app's own pages                    |
| Has Reload in its right-click menu           | `feel-native.ts`. In dev, ⌥ and a right-click still gives Inspect Element  |
| Leaves full screen on Escape, on a Mac       | `feel-native.ts`                                                          |
| Reloads on F5, finds on Ctrl+F, on Windows   | `browser_accelerator_keys(false)` in `main_window.rs`                     |
| Bounces, selects everything, drags images    | `base.css`                                                                |

## Things to know

- **In shortcuts, write `Mod`.** A native menu on Windows fails altogether if an item's shortcut has any key in it but Ctrl, Alt and Shift.
- **Starting the app again brings the first copy forward.** The plugin that does it has to be the first one registered, so a second copy stops before it's done anything.
- **A window's size is kept in points, not pixels.** `window_state.rs` says why, and why we don't use Tauri's plugin.
