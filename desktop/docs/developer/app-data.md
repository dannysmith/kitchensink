# App data

## Settings

Rust holds the settings, and keeps them in `settings.json`. Each window has a copy in `settingsStore`.

| On      | The file is in                                                               |
| ------- | ---------------------------------------------------------------------------- |
| macOS   | `~/Library/Application Support/is.danny.kitchensink.desktop/`                |
| Windows | `%APPDATA%\is.danny.kitchensink.desktop\`                                    |
| Linux   | `~/.config/is.danny.kitchensink.desktop/`                                    |

A dev build's identifier ends in `.dev`, so it has settings of its own.

**To add a setting,** add a field to `Settings` in `src-tauri/src/settings.rs`, and its default below. Then run `bun run bindings`. The defaults are generated into the TypeScript, so that's the only place they're written. If the app has to do something when it changes, do it in `apply`.

Give it a control in one of the panes in `src/components/settings/`. `ExampleSettings.tsx` has one of each kind to copy from. Its settings do nothing, and they're kept together under `examples` so they're easy to take out. A new pane goes in `src/config/settings-panes.ts`.

**To read one,** use `useSettingsStore(state => state.settings.theme)`. **To change one,** use `useSettingsStore.getState().change({ theme: 'dark' })`, or `changeGroup('quickPane', { enabled: false })` for one in a group. Then:

1. The store changes at once, so the window shows it straight away.
2. Rust follows the setting, saves the file, and tells the other windows.
3. If saving fails, the user is told, and the store goes back to what's in the file.

Quick changes are saved one at a time, in order.

**Nothing can leave a broken file,** or lose one:

- The new contents go in a file beside it, which then takes its place, so a crash leaves either the old or the new. Use `write_safely` in `files.rs` for any file that matters.
- A setting that isn't in the file has its default, so one from an older version still works.
- A value that doesn't fit, such as an option a later version took away, makes the whole file one that can't be read. Before taking one away or renaming it, have the setting accept the old value too, such as with `#[serde(alias)]`.
- A file that can't be read is renamed to `settings.broken-<time>.json`, and the user is told. If it can't be renamed, nothing is saved that session, because that would destroy it.

Settings are fetched before a window draws anything, so it never shows the wrong ones first.

## Everything else

- **Settings that Rust follows** are followed in `settings::apply`, before they're saved. If it can't follow one, such as a quick pane shortcut that another app has, the change isn't saved, and the user's told why. It only follows what's changed, so a shortcut it couldn't have when it started doesn't stop every other setting being saved.
- **The window's size and position** are in `window-state.json`, which `window_state.rs` writes when the window closes and when the app quits. On a Mac that's the same folder as the settings. On Windows and Linux it's the one for what belongs to this computer (`app_local_data_dir`).
- **The sidebars' widths** are in the webview's `localStorage`, saved by `react-resizable-panels`. Only put things there that nobody would mind losing.
- **The log** is in a folder of its own. See `errors-and-logging.md`.
