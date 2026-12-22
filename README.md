# Kitchen Sink

A real project with no business features. It has everything I'd want around a new app before building the app itself: the repo layout, checks, CI, releases, updates, docs, a website and the tooling that lets coding agents work on it. I use it as a reference when I start something new.

It's at an early stage, and most of what's listed below isn't built yet.

## What it does

Kitchen Sink is an inbox. You drop a line of text into it from whatever is nearest, and it's there on everything else. Later you tick it off, delete it, or drain the sink into a folder of Markdown files. Each line is called a dish, and dishes are kept in a private [atproto](https://atproto.com) space that belongs to you.

That's deliberately as small as it can be. It's only there so the apps have something to read and write.

## What's in the repo

| Folder     | What it is                             |
| ---------- | -------------------------------------- |
| `desktop/` | The desktop app, built with Tauri      |
| `website/` | The website, at `kitchensink.danny.is` |
| `apple/`   | The iPhone, Watch and native Mac apps  |
| `cli/`     | The `kitchensink` command              |
| `server/`  | The web API and its admin panel        |

Each one installs, builds and is released by itself. What they share is at the top:

| Folder       | What it is                                                        |
| ------------ | ----------------------------------------------------------------- |
| `lexicons/`  | The schemas for Kitchen Sink's data on atproto                    |
| `fixtures/`  | Test dishes, which every product must accept or refuse            |
| `local-pds/` | An atproto server for this machine alone, which dev builds use    |

## Licence

[MIT](LICENSE)
