# Testing

`bun run check:all` runs every test on both sides. `bun run test` runs the front end's in watch mode, and `bun run rust:test` runs Rust's. `bun run test:app` runs the smoke tests below, on bun's own runner. Plain `bun test` would try to run Vitest's tests, and fail.

## What to test where

Test each behaviour at the cheapest level that can see it go wrong.

| Level           | What belongs there                                  | How                              |
| --------------- | --------------------------------------------------- | -------------------------------- |
| Rust            | Logic, and anything that touches files              | Plain functions, `tempfile`      |
| `lib/`          | Logic with no React in it                           | Plain input and output           |
| Components      | What the user sees and does, and what Rust is asked | `renderWithProviders`, jsdom     |
| The running app | Layout, WebKit, native menus and windows            | By looking, with `bun run app`, and the few smoke tests below |

Logic inside a component belongs in `lib/` with a test of its own, not in a render.

## Writing one

- **Fake the outside world, never our own modules.** That means Rust, and plugins that open native UI. A stand-in for our own code can drift from it and still pass.
- **Names say the behaviour:** `it('shows the version Rust gives it')`, `fn only_dev_identifiers_count_as_dev()`. No "should", no `test_`.
- **Several cases of one behaviour are a table:** `it.each` in TypeScript, and a loop in Rust with the case in each assertion's message.
- **Check the whole value,** not that it's truthy or contains a part.
- **See it fail.** Break the code it protects and check that it goes red for the right reason.
- **Don't test what the types already say,** or that a deleted feature is gone.

## Faking Rust

Every test starts with a fake Rust side that rejects any command. Stub the ones the code calls with `mockCommands`, from `@/lib/bindings`. It's generated with the bindings, so a stub is typed like the command.

```tsx
const rust = mockCommands({ getAppVersion: () => '1.2.3' })
renderWithProviders(<WindowsMenu />)
expect(rust.calls).toEqual([{ command: 'getAppVersion', args: {} }])
```

A stub that rejects makes the command fail. Rust's errors are plain objects with a `kind` and a `message`, as in `settingsStore.test.ts`. Calling `mockCommands` again replaces every earlier stub, and forgets who was listening for events.

`fakeSink` in `src/test/sink.ts` stands in for Rust's dishes, and sends the event Rust sends when they change. `MainArea.test.tsx` uses it.

Every store goes back to how it started after each test. Some of the outside world is faked for every test:

- **The log,** so logging does nothing. Check what was logged with `expect(logError).toHaveBeenCalledWith(…)`.
- **Native menus and the window,** in `src/test/native.ts`. `nativeMenu` has what was made and what popped up, `clickMenuItem` clicks an item, and `nativeWindow`'s functions are spies.
- **The updater, and restarting,** also in `src/test/native.ts`. Set `nativeUpdater.available` to a version for there to be an update, or `failure` for checking to fail. It records whether the update was installed and the app restarted.

Fake any other plugin with `vi.mock` in the test that needs it. To test how something looks on another platform, set the key a dev build uses, before anything reads it, as `TitleBar.windows.test.tsx` does.

## Smoke tests

`bun run test:app` runs a few tests of the running dev app, in `scripts/app/app.smoke.ts`. They're for what only the whole app can show: that both windows are there, that a dish dropped in the quick pane reaches the main window, that a change of theme reaches both, and that a panel that crashes leaves the rest working. They put everything back as it was.

Nothing runs them by itself, and CI can't, because they need the app running. Run them after a change that touches more than one part of the app.

**Keep them to about five.** Each one is slow, and needs the app, and anything a component test can see belongs in one of those. Add one only for something that's gone wrong between the parts.

## Where they go

- **A test sits beside what it tests:** `MainArea.tsx` and `MainArea.test.tsx`.
- **`src/test/` is for what tests share,** and has no tests in it. `setup.ts` runs before each test. `render.ts` has `renderWithProviders`, which uses the same providers as the app's windows.
- **Rust's tests are in a `tests` module** at the bottom of the file they test.
- **A test that writes files uses `tempfile`,** never a fixed path, so one that fails leaves nothing behind.
