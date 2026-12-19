# Kitchen Sink's desktop app

A Tauri 2 app: Rust in `src-tauri/`, and React 19 with TypeScript in `src/`. It's styled with Tailwind 4, and its components come from shadcn on Base UI.

## Commands

```bash
bun run check:all   # every check and test, TypeScript and Rust. Run before finishing
bun run fix:all     # fixes lint and formatting
bun run tauri:dev   # the dev app. Danny runs this, so never start it
```

Each step of `check:all` is a script of its own, so one can be rerun alone. Tests run with `bun run test:run`, which is Vitest. `bun test` is bun's own runner.

## Rules

Rules tagged _(ast-grep)_, _(Oxlint)_ or _(Vite)_ fail `check:all`.

- **Colours come only from the tokens in `src/App.css`,** never Tailwind's palette. Each token holds its light and dark values together, so one change covers both themes. _(ast-grep)_
- **Don't write `useMemo`, `useCallback` or `React.memo` by default.** The React Compiler does it.
- **Every component and hook must compile with the React Compiler.** It can't handle some syntax, such as `try`/`finally` or a `throw` inside `try`. Move that logic into a plain function. A vendored component can opt out with `'use no memo'`. _(Oxlint, Vite)_
- **Keep `oxc-transform-react` in the range `@vitejs/plugin-react` asks for** in its peer dependencies. It's the React Compiler's Rust port, and it's still experimental. Newer versions install without an error, and some have given stale values.
- **Merge class names with `cn` from the `cn` package.** It's shadcn's own, and replaces `clsx` and `tailwind-merge`.
- **Test in the app, not Chrome.** A Mac uses WebKit, where some CSS that works in Chrome doesn't.

## Dev builds

`bun run tauri:dev` runs a separate app, Kitchen Sink Dev (`is.danny.kitchensink.desktop.dev`), with its own data and logs. A debug build with the release identifier refuses to start, because it would share data with the installed app. To build a debug app that runs, add `--config src-tauri/tauri.dev.conf.json` to `tauri build --debug`.

The dev app's output is in `~/Library/Logs/is.danny.kitchensink.desktop.dev/tauri-dev.log`.

## In Claude Code's sandbox

- **After adding a crate, run `cargo fetch` by itself.** It's the only Cargo command that runs outside the sandbox, so nothing else can download crates.
- **`tauri build` fails,** because the sandbox blocks the file watcher Tauri's CLI needs. It has to run outside.
