# Styling

## The files

`src/styles/` has the CSS, one job to a file:

| File         | What's in it                                                                  |
| ------------ | ----------------------------------------------------------------------------- |
| `tokens.css` | Every value someone might want to change, once each, as a CSS variable        |
| `theme.css`  | Tells Tailwind about the tokens. It has names and no values                   |
| `base.css`   | What elements look like before any class is added                             |
| `index.css`  | Puts them together, after Tailwind                                            |

Everything is in one of Tailwind's cascade layers, which go `theme`, `base`, `components`, `utilities`. A class beats a base style because its layer comes later, so nothing needs `!important` to win.

## Tokens

Components never hold a colour, and never mention dark mode. They use a token, and the token knows both.

**Two colours make most of the others.** The greys are `--foreground` mixed into `--background`, by the strengths in `tokens.css`. So a theme that sets only those two gets borders, fills and secondary text that suit them. Dark mode and the system's "increase contrast" setting turn the strengths up.

**Loading themes isn't built, but nothing would have to move.** A theme is some of the tokens set again, as inline styles on `<html>`. The token names would then be public, and renaming one would break people's themes.

To add a token:

1. Put it in the right group in `tokens.css`, with a comment saying what it's for. Work it out from another token if you can. If it can't be, write a colour as `light-dark(…)` in `oklch`.
2. If it's a colour, add `--color-<name>: var(--<name>)` to `theme.css`, which makes `bg-<name>`, `text-<name>` and the rest. A test fails if you forget.

The styleguide reads `tokens.css`, so it's there already.

- **Check the contrast of anything used for text,** in both themes: 4.5:1 against what it's on.
- **For a tint, use opacity where it's used,** such as `bg-warning/10`, rather than adding a token.
- **Don't name one `--color-…`, `--shadow-…`, `--font-sans` or `--font-mono`.** Those are Tailwind's, and a clash breaks its classes without an error.
- **Don't register one with `@property`.** WebKit then gets `light-dark()` wrong.

Writing a colour anywhere else is a lint error, and Tailwind's own palette is switched off.

## Light and dark

The theme belongs to the native window. Tauri passes it on to the page, where `light-dark()` and Tailwind's `dark:` both follow it. There's no provider, no class on `<html>`, and nothing to keep in step between windows. Native menus and dialogs match too.

It takes a moment to reach the page, so code that changes it and then looks has to wait. `bun run app theme dark` does.

A token covers nearly everything, so `dark:` is for shadcn's components, which have some of their own.

## Tailwind or plain CSS

- **Tailwind classes, in the component,** for nearly everything.
- **Plain CSS, in `base.css`,** for how elements look and behave everywhere.
- **Plain CSS, in a file beside the component,** when the classes get harder to read than the CSS would be: several states that depend on each other, keyframes, or styling something that isn't ours. Put it in `@layer components`.

**Components adapt to the space they're in, not to the window.** A sidebar can be narrow in a wide window. Put `@container` on the parent and use `@sm:`, `@md:` and so on inside it, never `sm:` or `md:`.

## What the webview supports

The oldest we support is Safari 17.5, which is as new as macOS 12 can have. Windows has a current Chromium. Check anything newer than that before relying on it, and look at it in the app, because a Mac uses WebKit and not Chrome.

Vite's `build.target` is set to the same version, so a release has the same CSS as the dev app.

## The styleguide

`bun run app goto /styleguide.html` opens it in the dev app, and `bun run app styleguide` takes a picture of every section in light and dark. It's also at `localhost:1620/styleguide.html` in a browser, where anything that needs Tauri won't work. It isn't in a release.

Each section is listed in `src/styleguide/sections.tsx`, and has to fit in the window at its usual size so that a picture has all of it. Add every shared component to one, in each of its states.
