# Kitchen Sink's desktop app

A Tauri 2 app: Rust in `src-tauri/`, and React 19 with TypeScript in `src/`. It's styled with Tailwind 4, and its components come from shadcn on Base UI.

## Commands

```bash
bun run check:all   # every check and test, TypeScript and Rust. Run before finishing
bun run fix:all     # fixes lint and formatting
bun run bindings    # regenerates src/lib/bindings.ts after a change to a Rust command
bun run tauri:dev   # the dev app. Danny runs this, so never start it
bun run app help    # see and drive the running dev app, and read its logs
bun run test:app    # the smoke tests, which need the dev app running
bun run release     # cuts a release, or tags a test build. See docs/developer/releases.md
```

Each step of `check:all` is a script of its own, so one can be rerun alone. Tests run with `bun run test:run`, which is Vitest. `bun test` is bun's own runner, which only the smoke tests use.

## Rules

Rules tagged _(ast-grep)_, _(Oxlint)_, _(Vite)_ or _(cargo test)_ fail `check:all`. The reasons are in `docs/developer/`.

- **Call Rust through `commands` from `@/lib/bindings`,** never `invoke`. _(Oxlint)_
- **Never edit `src/lib/bindings.ts`.** It's generated, and committed. _(cargo test)_
- **Hooks go in `src/hooks/`, and `src/lib/` has no React in it.** _(ast-grep, which finds hooks in the wrong place)_
- **Select each value from a store,** and never destructure one. Outside rendering, read with `getState()`. _(ast-grep)_
- **Anything the user can do in the main window is a command,** in `useAppCommands` or added with `useCommands`. Don't write a shortcut, a menu item or a palette entry any other way.
- **Change settings through `settingsStore`,** which saves them. Rust has the defaults.
- **Log with `@tauri-apps/plugin-log`,** never `console`. _(Oxlint)_
- **A command that can fail returns `AppError`.** In the front end, use `toAppError` for what the user sees and `describeError` for the log.
- **Give a mutation `meta: { failure: … }`.** If it fails, the user's told that.
- **Anything that takes time to save registers with `beforeQuit`,** so that quitting waits for it.
- **Ask `PLATFORM` from `@/lib/platform` which platform it is,** so that a dev build can look like another one.
- **Put an `ErrorBoundary` around anything that could break by itself,** such as a panel.
- **Colours come only from the tokens in `src/styles/tokens.css`,** which know light and dark. Never write one out or use Tailwind's palette. _(ast-grep)_
- **Components adapt with container queries** (`@container`, `@md:`), not the window's width (`md:`). _(ast-grep)_
- **Look in the styleguide before building a component,** and add every shared one to it.
- **Don't write `useMemo`, `useCallback` or `React.memo` by default.** The React Compiler does it.
- **Every component and hook must compile with the React Compiler.** It can't handle some syntax, such as `try`/`finally` or a `throw` inside `try`. Move that logic into a plain function. A vendored component can opt out with `'use no memo'`. _(Oxlint, Vite)_
- **Keep `oxc-transform-react` in the range `@vitejs/plugin-react` asks for** in its peer dependencies. It's the React Compiler's Rust port. Versions outside that range install without an error, and can compile components that show stale values.
- **Merge class names with `cn` from the `cn` package.** It's shadcn's own, and replaces `clsx` and `tailwind-merge`.
- **Check your work in the running app** with `bun run app`, in light and dark. The `app-control` skill says how.
- **Test in the app, not Chrome.** A Mac uses WebKit, where some CSS that works in Chrome doesn't.

## Dev builds

`bun run tauri:dev` runs a separate app, Kitchen Sink Dev (`is.danny.kitchensink.desktop.dev`), with its own data and logs. A debug build with the release identifier refuses to start, because it would share data with the installed app. To build a debug app that runs, add `--config src-tauri/tauri.dev.conf.json` to `tauri build --debug`.

Its logs are in `~/Library/Logs/is.danny.kitchensink.desktop.dev/`. `Kitchen Sink Dev.log` is the app's own, and `tauri-dev.log` is what Vite and Cargo print.

A dev build only signs in to the local PDS, and signs itself in as `alice.test` when it starts. Danny runs the local PDS with `bun run local-pds`. If it isn't running, the log says so, and nothing about the account works.

If its window goes blank after a change to `vite.config.ts` or the lockfile, the page reloaded while Vite was restarting. It can't recover by itself. `bun run app reload` loads it again.

## In Claude Code's sandbox

- **After adding a crate, run `cargo fetch` by itself.** It's the only Cargo command that runs outside the sandbox, so nothing else can download crates.
- **`tauri build` fails,** because the sandbox blocks the file watcher Tauri's CLI needs. It has to run outside.

## Developer docs

In `docs/developer/`. Read the ones for what you're changing.

- `architecture-guide.md`: where things go, how the two sides talk, where state lives, and how to add a command
- `atproto.md`: signing in, where the session is kept, what each kind of build signs in to, and what to know about atrium
- `app-data.md`: settings, the file they're in, and how to add one
- `commands.md`: commands, the palette, shortcuts and the native menu
- `cross-platform.md`: what differs on macOS, Windows and Linux, closing and quitting, and how to see the others on a Mac
- `windows.md`: the main window and the quick pane, how windows talk, and how to add one
- `errors-and-logging.md`: where the log is, errors from Rust, and what happens to the ones nobody handles
- `agent-tooling.md`: how `bun run app` works, and how to add a command to it
- `styling.md`: tokens, light and dark, when to use plain CSS, and the styleguide
- `ui-patterns.md`: shadcn, forms, toasts and dialogs
- `testing.md`: what to test at which level, and how to fake Rust
- `releases.md`: releasing, test builds and hotfixes, the release workflow, the updater, and the secrets
