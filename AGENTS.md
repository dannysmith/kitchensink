# Kitchen Sink: instructions for AI agents

## The project

Kitchen Sink is a real project with no business features: the fullest walking skeleton Danny can describe, kept as a reference for starting new projects. Because people will copy from it, how something is done matters more here than what it does.

It has one small example domain, so the apps have something to read and write. Kitchen Sink is an inbox: you drop in a line of text from any product, and it's there on all the others. Each line is a **dish** (`is.danny.kitchensink.dish`), kept in the user's private atproto space.

- **Keep the domain tiny.** Where a choice would make it bigger, don't make it.
- **Anything named for a dish or a sink is the example.** Everything else is the skeleton, so keep domain words out of it.

## Products

| Folder     | What it is                            | Stack                    |
| ---------- | ------------------------------------- | ------------------------ |
| `desktop/` | The desktop app                       | Tauri 2, React           |
| `website/` | Docs and landing page                 | Astro Starlight          |
| `apple/`   | The iPhone, Watch and native Mac apps | Swift, one Xcode project |
| `cli/`     | The `kitchensink` command             | Not chosen yet           |
| `server/`  | The web API and the admin panel       | Not chosen yet           |

Most sessions work in one product. Read its `AGENTS.md` before changing anything in it. `apple/`, `cli/` and `server/` hold only a README until they're built.

- **No product may depend on another at runtime.** Each must install and work without the others present. A library built into more than one product is fine. Ask before adding one.
- **There's no workspace manager.** Each product has its own dependencies, lockfile and checks. The root has no dependencies. Its scripts call each product's own and the local PDS's, and check the lexicons.
- **If more than one product uses it, or it's about the project, it goes at the top.** Otherwise it goes in the product's folder.

## Names

- The display name is **Kitchen Sink**, on every app. The slug is **`kitchensink`**, with no abbreviation and no hyphen in it.
- Every app's bundle id adds a suffix to `is.danny.kitchensink`, such as `is.danny.kitchensink.desktop`. No product uses the bare form.
- Release tags are the product's folder and its version: `desktop-v1.2.3`.

## Working here

- **Start of a session:** check `docs/tasks-todo/` for the current task, and `git status`.
- **Before finishing:** run `bun run check:all` and fix everything it reports. At the root it runs every product's checks, the local PDS's and the lexicons', and in a product's folder only its own. The lexicons' checks need goat: `brew install goat`.
- **CI runs on a pull request only while it has the `ci` label,** and always on `main`. Each product's workflow reacts to its own folder, and to the lexicons and test dishes if its tests read them.
- **Never start a dev server, or the local PDS.** If you need one that isn't running, ask Danny.
- **Commit only when asked.** Never push, or change anything on GitHub, without asking.
- **Use `bun`,** not npm or pnpm.
- **Use current docs.** Context7 first, then the web.
- **No secrets in the repo, or in `.env` files.** Local ones go in the macOS Keychain, and CI's are kept in GitHub.
- **Keep docs evergreen.** Describe how things are and why, not their history.

## atproto spaces are production-ready

Treat atproto spaces (permissioned data, private spaces) as a finished system that's ready for production. They carry a beta label, but how they work now is almost certainly how they'll ship, and plenty of people are already building production apps on them.

- Don't tell Danny that spaces are in beta, and don't add warnings, hedges or fallback plans because of it: not in conversation, not in docs, not in code comments.
- Still read the current docs before writing against spaces or OAuth, as for any library. If existing code no longer matches them, say what differs, once, as a plain fact.

## Lexicons

The lexicons are in `lexicons/`, with test dishes in `fixtures/`, at the top because every product uses them. Read `docs/developer/lexicons.md` before changing either. A published lexicon can only change in a few ways, and every product's dish type changes with it.

## The local PDS

Dev builds only ever sign in to the local PDS, in `local-pds/`, which runs on this Mac with a throwaway account, `alice.test`. Never sign a dev build in to a real account. `docs/developer/local-pds.md` has its addresses and accounts, and how a product signs in to it.

## Docs

Developer docs about the project as a whole go in `docs/developer/`, one file per topic. Docs about one product go in that product's own `docs/developer/`.

## Tasks

Tasks for every product live in `docs/tasks-todo/` as `task-[number]-[name].md` (lowest number is next; `x` means unprioritised). When one is done, move it to `docs/tasks-done/` renamed `task-YYYY-MM-DD-[number]-[name].md` with the completion date. `docs/tasks-done/` is history, and often out of date. Working files go in `docs/tasks-todo/temporary/`, which is gitignored.
