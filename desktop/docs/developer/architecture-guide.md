# Architecture guide

How the desktop app fits together, and why. `AGENTS.md` has the rules in a line each, and this doc has the reasons.

## Where things go

The front end, in `src/`:

| Folder        | What goes in it                                                              |
| ------------- | ---------------------------------------------------------------------------- |
| `windows/`    | A folder for each window: its entry point, its layout and its own parts      |
| `components/` | UI that isn't tied to one window, in a folder for each feature. shadcn's components are in `ui/` |
| `hooks/`      | Every `use…` function, one to a file. Those that read from Rust are in `queries/`, and those that change something through it in `mutations/` |
| `stores/`     | Zustand stores, one to a file                                                |
| `lib/`        | TypeScript with no React in it. There's no `utils/`: this is it              |
| `config/`     | Lists you edit to extend the app, with no logic in them                      |
| `styles/`     | The CSS. See `styling.md`                                                    |
| `styleguide/` | A page showing every token and shared component. Dev only                     |
| `test/`       | What tests share. Tests themselves sit beside what they test                 |

A folder is made when something first goes in it. Import across folders with `@/`, and within a folder with `./`.

**`lib/` has no React** so that its code can be used anywhere and tested without rendering anything.

Rust, in `src-tauri/src/`:

| Module          | What goes in it                                                            |
| --------------- | -------------------------------------------------------------------------- |
| `lib.rs`        | Starts the app. Nothing else                                               |
| `commands/`     | What the front end can call, with a file for each area                     |
| `atproto/`      | Signing in with an atproto account, and the session. See `atproto.md`      |
| `dishes/`       | The example's dishes, kept in memory, and a dish as the PDS keeps it       |
| `main_window.rs` | Makes the main window, and says what closing it does                      |
| `window_state.rs` | Remembers its size and position                                          |
| `quick_pane.rs` | The quick pane, and its shortcut. See `windows.md`                         |
| `quit.rs`       | Has quitting wait for the page. See `cross-platform.md`                    |
| `links.rs`      | Opens links in the browser, and not in the app's window                    |
| `settings.rs`   | The settings, and the file they're in. See `app-data.md`                   |
| `files.rs`      | Writing files so that a crash can't break one                              |
| `events.rs`     | What Rust tells the front end without being asked                          |
| `bindings.rs`   | The list of commands and events, and the TypeScript generated from it      |
| `error.rs`      | What a command returns when it fails                                       |
| `logging.rs`    | The log file                                                               |
| `dev_identity.rs` | Keeps a dev build apart from the installed app. Debug builds only    |
| `agent_bridge/` | Lets agents drive the app. Debug builds only                               |

## Starting a window

Each window has its own page and its own React tree. Its entry point calls `renderWindow` (`windows/renderWindow.tsx`), which gives every window the same error handling and providers. `windows.md` has the rest.

## Calling Rust

Rust does everything that touches the machine. The front end calls it through `commands` from `@/lib/bindings`, which tauri-specta generates from the Rust, so both sides agree on names and types. Calling Tauri's own `invoke` is a lint error, because nothing checks what's passed to it.

**A command that fails rejects its promise** with an `AppError`, like any other async function. `errors-and-logging.md` has how to handle one. tauri-specta can return a result object instead. It doesn't here, because a query can call a command directly, an error nobody handles still reaches the log, and there's one way for a call to fail rather than two.

To add a command:

1. Write it in the right file in `commands/` with `#[tauri::command]`. Keep it thin: the work goes in a plain function the tests can call.
2. Add it to `collect_commands![]` in `bindings.rs`.
3. Run `bun run bindings` and commit `src/lib/bindings.ts`. The dev app also does this each time it starts, and a test fails while the file is out of date.

To send the front end something it didn't ask for, add an event to `events.rs` and to `collect_events![]`, and listen with `events` from `@/lib/bindings`. `useRustToasts` is the one to copy.

Types that cross over derive `specta::Type`. Keep 64-bit integers out of them, because JavaScript can't hold the large ones.

## State

Where the data comes from decides where it lives:

| The data                                                          | Where it lives    |
| ----------------------------------------------------------------- | ----------------- |
| Read from Rust, such as the app's version                         | TanStack Query    |
| The app's own, and shared: what's showing, what's selected        | A Zustand store   |
| One component's own, such as what's typed in a field              | `useState`        |

Settings are the exception. They come from Rust but live in a store, because a change shows before it's saved. `app-data.md` has how.

**Stores** are one to a file, called `use<Thing>Store`, with their actions inside. `uiStore` is the one to copy.

- **Select each value:** `useUiStore(state => state.sidebars.left)`. Destructuring the store renders the component again whenever anything in it changes.
- **Read with `getState()` outside rendering,** in event handlers, effects and `lib/`. It's always current, and doesn't subscribe to anything.
- **Wrap a selector that makes an object or an array in `useShallow`.** It's a new one every time otherwise, and the component loops.

**Hide panels, don't unmount them.** A panel that's unmounted loses its scroll position and whatever was being typed in it. `useSidebarPanel` collapses the sidebars to no width. The right sidebar's panels stay mounted in React's `Activity`, which stops their effects while they can't be seen, so they do no work.

## Data from Rust

Anything read from Rust goes through TanStack Query, with a hook for each query in `hooks/queries/` and every key in `lib/query-keys.ts`. `useDishesQuery` is the one to copy.

The defaults in `lib/query-client.ts` suit an app reading from its own machine. Data stays fresh until something invalidates it, and a failed command isn't tried again. A query that reads from the network should set its own.

**Rust says when data has changed, and every window reads it again.** A command that changes something sends an event, such as `DishesChanged`, to every window, and `connectQueries` in `lib/query-client.ts` invalidates the queries it affects. So nothing that changes data has to invalidate anything itself, and a change made in one window shows in the others.

**Changing something** from a component is a mutation, with a hook in `hooks/mutations/`, when the component needs to know it's under way or how it went. Give it `meta: { failure: "Couldn't …" }`, and if it fails the user's told, with nothing else to write. A command in the palette or a menu can call Rust directly, because `runCommand` does the telling.

**A query that has to work for its part of the window to make sense** sets `throwOnError`. If it fails, the nearest error boundary shows the error screen, and Try again reads it again.

## What a window may do

Each window has a file in `src-tauri/capabilities/`, named after it, listing the Tauri features it may use. Add a permission when something needs it.

The content security policy in `tauri.conf.json` allows the app's own files, calls to Rust, images written into the page as data, GitHub's API, which the update dialog reads release notes from, and pictures from Bluesky's servers, which the sign-in form suggests accounts with. Anything else loaded or fetched from elsewhere has to be added to it. Requests made from Rust aren't affected.

## Adding things

Where to start, for each of the usual ways to extend the app. The doc in the last column has the steps.

| To add                            | Start in                                                   | Then see             |
| --------------------------------- | ---------------------------------------------------------- | -------------------- |
| Something the user can do         | `useAppCommands`, or `useCommands` in a component          | `commands.md`        |
| Something the front end asks Rust | A file in `src-tauri/src/commands/`                        | "Calling Rust" above |
| A setting                         | `Settings` in `settings.rs`                                | `app-data.md`        |
| A panel in the right sidebar      | `config/right-panels.ts`                                   | `ui-patterns.md`     |
| A window                          | A folder in `src/windows/`                                 | `windows.md`         |
| A component                       | The styleguide, to see whether there's one already         | `ui-patterns.md`     |
| An agent command                  | `agentActions` in the window's `dev.ts`                    | `agent-tooling.md`   |
