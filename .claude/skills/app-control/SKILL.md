---
name: app-control
description: See and drive Kitchen Sink's running desktop dev app with `bun run app`, using screenshots in light and dark, an outline of the UI, clicks, typing and the logs. Use whenever a change affects what the desktop app shows or does, when checking something in the real app, when reproducing a bug, or when reading its logs.
---

# App control

`bun run app` drives the dev app Danny keeps running with `bun run tauri:dev`. Run it in `desktop/`. It works from the sandbox, and the app doesn't have to be in front and never takes focus. `bun run --silent app help` lists every command and flag.

**Never start the dev app.** If it isn't running, ask Danny to start it.

## Checking a change

1. Make the change. Vite loads front-end changes by itself. After a change to the Rust, run `app wait --restart` straight away, which waits for the app to rebuild and come back.
2. Get the app into the right state. `app run-command <id>` does anything in the command palette, and `--list` has them all. Otherwise use `click`, `fill` and `key`.
3. Look at `app tree` and `app state`. They're much cheaper to read than a picture, and enough for most behaviour.
4. For anything about how it looks, `app shot <name>` saves a PNG in light and one in dark to `docs/tasks-todo/temporary/`. Read both.
5. Read what's printed after a command. If the app logged an error meanwhile, it's there.

To see exactly what a change did to the look, take a shot before and after and compare them with `app diff`. Two shots of an unchanged page are identical, so any difference is real.

## When something's wrong

- **`app logs`** has the last half hour's warnings and errors, from Rust, the front end and the dev terminal. Read it before guessing.
- **Nothing happens after a Rust change:** it probably didn't compile. `app logs --source=dev` has the error.
- **The window is blank, or the page hasn't loaded:** try `app reload`.
- **`@12 isn't on the page now`:** numbers only last until the next `tree`. Run it again.

## Good to know

- **A number from `tree` or a label is better than a CSS selector,** because it's what the user would see.
- **Native UI can't be seen or clicked:** menus, file pickers and the traffic lights. Don't open a file picker, or right-click anything that has a native menu, such as a dish. Only Danny can close them.
- **`app seed`** puts the dishes in a known state. Run it before a picture of the main window.
- **`app quick-pane show`** opens the quick pane over whatever Danny's doing. Act on it with `--window=quick-pane`, and hide it again as soon as you've finished.
- **Keys sent with `key` don't reach the native menu.**
- **After changing anything in `src/lib/agent-bridge/`, run `app reload`.**
- **Put the app back** to how you found it when you've finished: its size, and the page it was on.

`desktop/docs/developer/agent-tooling.md` says how it works, and how to add a command when something keeps taking several steps.
