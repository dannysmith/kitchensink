# Windows

Each window is a page of its own, with its own React tree.

| Window         | Page              | Made by                  | What it's for                                   |
| -------------- | ----------------- | ------------------------ | ----------------------------------------------- |
| `main`         | `index.html`      | `main_window.rs`         | Everything                                      |
| `quick-pane`   | `quick-pane.html` | `quick_pane.rs`          | Dropping a line in from any app, with a shortcut |

## What every window has

`renderWindow` (`src/windows/renderWindow.tsx`) starts each one the same way:

- errors logged, and a crash kept to the part it's in
- the settings, before anything's drawn
- queries read again when Rust says their data has changed
- commands run when another window asks for them
- the platform, for the title bar and shortcuts, and nothing that gives away a web page

The theme isn't on the list, because Rust sets it on every window itself.

The main window is made hidden, and its entry point shows it once there's something in it. If that hasn't happened after five seconds, Rust shows it anyway.

In dev, each window's `dev.ts` gives agents a way in. `bun run app` acts on the main window, and `--window=quick-pane` on the other.

## Adding one

1. **A folder in `src/windows/`,** with a `main.tsx` that calls `renderWindow`, and a `dev.ts` that calls `installAgentBridge`.
2. **A page at the top of `desktop/`,** like `quick-pane.html`, and the page in `build.rollupOptions.input` in `vite.config.ts`. A page that isn't there is quietly replaced with `index.html`, so the new window runs the main window's code.
3. **A capability file** in `src-tauri/capabilities/`, named after it, with only what it needs.
4. **The window in Rust,** with `links::keep_in_app`, so links open in the browser. Make it as the app starts if it has to open fast, and keep it hidden until it's wanted.

## How windows talk

**They share nothing.** Each has its own stores, its own cache and its own copy of the settings. Never try to reach into another window's store.

- **Shared data is held by Rust,** which sends an event to every window when it changes. Each window reads it again. A dish added in the quick pane shows in the main window this way, and the settings work the same.
- **To do something that belongs to another window,** ask it to run one of its commands, by id, with `commands.runCommandIn('main', 'quick-pane-settings')`. Rust sends it a `RunCommand` event, and brings the main window forward first. The quick pane's settings button does this.

## The quick pane

A field over whatever the user's doing. Enter drops the line in and closes it. Escape or clicking anywhere else closes it, and what's typed stays for next time.

- **Its shortcut works in any app.** It's ⌥⌘K, or ⌥⇧⌘K in a dev build, so a dev build can run next to the installed app. Settings can turn it off or record another.
- **A shortcut that's taken** by another app isn't saved, and the user's told why. One that belongs to macOS itself, such as ⌘Space for Spotlight, is saved without complaint, because macOS doesn't say. If another app has the default as the app starts, it still starts, without the shortcut.
- **It's made as the app starts,** hidden, and shown and hidden after that, which is quicker than making it each time it's wanted.
- **It opens near the top of the display the mouse is on.**
- **It has no menu of its own.** On a Mac the menu bar is still the main window's.
- **It shows its own failures.** Only the main window has toasts, and one in the corner of the pane would be off its edge.

### On macOS

It's a panel, from `tauri-nspanel`, and not a window. `quick_pane.rs` lists what a panel needs, and what crashes one. Most of it is about opening over an app that's full screen without switching spaces, and about calls that crash on a panel. Read that before changing anything about it.

Its window is a little bigger than the card, which draws its own shadow. A panel can't have the material macOS puts behind the main window.

### Elsewhere

It's a window that stays on top. It can't open over an app that's full screen. Global shortcuts don't work on Wayland at all.

## Things to know

- **Changing the quick pane's frame or style crashes the app.** The dev command that makes the window look like another platform's only ever touches the main window.
