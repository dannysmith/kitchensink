# Errors and logging

When something goes wrong, the user sees something sensible and the log says what happened.

## The log

Rust and the front end write to one file, in dev and release builds alike. `src-tauri/src/logging.rs` sets it up.

| Build   | On macOS                                                                        |
| ------- | ------------------------------------------------------------------------------- |
| Release | `~/Library/Logs/is.danny.kitchensink.desktop/Kitchen Sink.log`                  |
| Dev     | `~/Library/Logs/is.danny.kitchensink.desktop.dev/Kitchen Sink Dev.log`          |

It's in `%LOCALAPPDATA%\<identifier>\logs\` on Windows and `~/.local/share/<identifier>/logs/` on Linux. Times are in UTC. A file that reaches 5 MB is renamed with its date, and the last two are kept.

`bun run app logs` shows what's in the dev app's, with what Vite and Cargo print. Rust uses the `log` macros. The front end uses `@tauri-apps/plugin-log`, never `console`, which a user's log doesn't have:

```ts
import { info, error as logError } from '@tauri-apps/plugin-log'

void info('Settings loaded')
void logError(`Couldn't save the settings: ${describeError(error)}`)
```

Release builds log at debug level too, so don't log anything that happens on every keystroke.

## Errors from Rust

A command that can fail returns `Result<_, AppError>` (`src-tauri/src/error.rs`): a `kind` the front end can act on, and a `message` the user can read. `?` turns the errors listed in that file into one. Add a kind when the front end does something different about it, not for every way to fail.

In TypeScript a failed command is a rejected promise, and what's caught has no type. So:

- **`toAppError(caught)`** for anything the user will see. It turns whatever was caught into a `kind` and a `message`.
- **`describeError(caught)`** for the log. It has the stack, and what caused it.
- **`toastError(summary, caught)`** from `@/lib/toast` does both: it tells the user what failed and why, and logs the rest.

## Errors nobody handles

They all end up in the log:

- **In the front end,** `renderWindow` listens for uncaught errors and rejected promises, and for the errors React catches, which come with the list of components they happened in. So leaving a promise with `void` is fine when there's nothing better to do about its failing.
- **In Rust,** a panic is logged before it's handled as usual. In a release build that ends the app.

## Error boundaries

An error while rendering takes down everything up to the nearest `ErrorBoundary`, and the error screen is shown in its place. There's one around each window, and one around each panel, so a broken sidebar leaves the rest working. Wrap anything else that could fail by itself.

A query with `throwOnError` throws its error while rendering, so its part of the window shows the error screen, and Try again reads it again. A mutation that fails says so in a toast, and so does a command.

A boundary only catches errors thrown while rendering. One in an event handler or a promise reaches the log, but nothing on screen changes, so handle those where they happen.

## Breaking it on purpose

A dev build has a command for each way to go wrong, under Developer in the palette. Agents can run them with `bun run app run-command`. `<CrashOn event="…" />` makes whatever it's inside throw when the window gets that event.
