# Agent tooling

`bun run app` lets a coding agent see and drive the running dev app: an outline of what's showing, screenshots in light and dark, clicks and typing, and the logs. `bun run app help` lists every command. The `app-control` skill (`.claude/skills/app-control/`) is how to use it, and this is how it's built.

None of it is in a release build. The Rust is compiled only into debug builds, and the front end's part is loaded only by the dev server.

## The three parts

- **The bridge** (`src-tauri/src/agent_bridge/`) is an HTTP server inside the app, on 127.0.0.1. It can run JavaScript in a window, take a picture of one, and size, theme or navigate it. It knows nothing about the app.
- **The page's side** (`src/lib/agent-bridge/`) is `window.__agentBridge`, the functions the JavaScript calls. `page.ts` has the ones that work on any page. Each window installs it from its own `dev.ts`, which can add to it. It isn't a React component, so it still works when the window has crashed.
- **The CLI** (`scripts/app/`) runs on bun. `commands/general.ts` has the commands that would work in any app, and `commands/app.ts` has this app's own.

When the app starts, it writes the bridge's port and a token to `agent-bridge.local` at the top of `desktop/`. Every request has to send the token, which keeps out web pages open in a browser. The file is in the checkout so that the CLI always finds the app that was built from the same one, and so that an agent's sandbox needs no extra access.

## Adding a command

First check that it's needed. `run-command` runs anything in the palette, and `click`, `fill` and `eval` do most other things. Add one when agents keep having to do something in several steps, or need the app in a state that's slow to reach by hand.

1. **Write the function it calls.** If it's about this app, add it to `agentActions` in the window's `dev.ts`. Call the app's own code, such as a store's action, rather than clicking through the UI. If it would work on any page, it goes in `page.ts`.
2. **Write the command.** Add it to `commands/app.ts` or `commands/general.ts`, calling the function with `callPage('name', …)`. Its name and arguments are type-checked.
3. **Wrap it in `changes(…)`** if it changes something. Any error the app logs while it runs is then printed after its output.

The help comes from the command's own `usage` and `help`. `sidebars` is the one to copy.

To add something to `app state`, pass `installAgentBridge` a function for it, under `state` in the window's `dev.ts`.

## Hidden windows

The dev window is usually behind others, and WebKit does less for a window nobody can see. It stops animation frames, slows timers, and doesn't run animations.

- **`idle`** waits for queries to finish, then skips to the end of every animation. Everything in `page.ts` does this before and after it acts.
- **`withFrames`** makes animation frames run during a call anyway, because Base UI waits for one before it opens or closes a popup. The CLI calls everything inside it. `eval` doesn't, so use `click` and `key` for popups.

## Things to know

- **`eval` can't change a store by importing it.** Once Vite has hot-reloaded a file, importing it again gets a second copy, and the window goes on using the first. Add an action to the window's `dev.ts`, or use one that's there.
- **`seed` puts the dishes in the same state every time,** with none selected. Use it before a picture.
- **Never right-click a dish,** or anything else with a native menu. It opens over the app, and only a person can close it.
- **The quick pane** is another window. `quick-pane show` opens it over whatever Danny's doing, and `quick-pane hide` closes it. Everything that acts on a window takes `--window=quick-pane`.
- **`run-command debug-look-like-windows`** shows the window as it is on Windows, and there's one for `linux`. It lasts until `debug-look-like-mac`.
- **`theme` changes the setting,** as the user would. `shot` only changes the window, and puts it back.

## What it can't do

- **Native UI** can't be seen or clicked: menus, file pickers, the traffic lights, and whatever shows through the window. Pictures are of the page only.
- **Events it sends aren't trusted ones,** so keys pressed with `key` don't reach the native menu.
- **Pictures only work on macOS.** The rest should work anywhere.

## Ports

| Port | What it's for                                                         |
| ---- | --------------------------------------------------------------------- |
| 1620 | Vite. It's set in `tauri.conf.json`, and `vite.config.ts` reads it     |
| 1622 | The bridge. It uses any free port if this one's taken                  |

They aren't Tauri's usual 1420, so this can run next to another Tauri app's dev server.

## Logs

`bun run app logs` reads the app's log and the dev terminal's (`errors-and-logging.md` says where they are), and doesn't need the app to be running. In dev, anything printed to the console is copied to the log too, marked `[console]`.

It needs to be able to read `~/Library/Logs`, which an agent's sandbox may not allow.
