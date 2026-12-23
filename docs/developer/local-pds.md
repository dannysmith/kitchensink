# The local PDS

A small atproto network on this Mac, which every product's dev builds sign in to, so a dev build never touches a real account. It runs Bluesky's reference PDS, the server Bluesky and most hosts run, so OAuth and spaces behave as they will for real. A PLC, which records DIDs, runs beside it in the same process. It's in `local-pds/`, with its own packages, and no product imports anything from it: they only know its addresses.

## Using it

- **Start it with `bun run local-pds`** from the root, and stop it with Ctrl-C. Run `bun install` in `local-pds/` first. It's a dev server, so only Danny starts it. An agent that needs it and finds it isn't running asks.
- **`bun run local-pds:reset`** puts the dev account's dishes back to the sample set while it runs.
- **To start again from nothing,** stop it and delete `local-pds/.data`. The accounts come back with the same handles, DIDs and password, and anything signed in to them has to sign in again.
- **It runs on Node 24 or later.** Bun installs its packages and runs its scripts, but can't load the PDS's database driver.

| Address                 | What it is                                             |
| ----------------------- | ------------------------------------------------------ |
| `http://localhost:2583` | The PDS, and its OAuth server                          |
| `http://localhost:2582` | The PLC                                                |
| `http://localhost:2584` | The helper: signs dev builds in, and suggests accounts |

| Account | What it's for |
| --- | --- |
| `alice.test` | The throwaway account that dev builds sign in to. It starts with five sample dishes |
| `lexicons.test` | Holds the lexicons in `lexicons/`, which are written into it each time it starts |

Every account's password is `hunter2`. They only exist on this Mac, so they're in the repo and aren't secrets.

## What it keeps

Everything is in `local-pds/.data`, which git ignores: the PDS's databases and files, a log of the PLC's operations, and secrets the PDS made the first time it started. Bluesky's PLC keeps its operations in Postgres or in memory, so this one keeps them in memory, writes each to the log, and reads the log back when it starts.

Each account's DID is made from a key derived from its handle. So a handle keeps its DID even after the data is deleted, and no keys are kept in the repo.

## Signing in to it from a product

A dev build signs in to the local PDS only, and refuses any other. To do that, it:

- allows `http`;
- resolves DIDs through the PLC at `http://localhost:2582`, and handles through the PDS with `com.atproto.identity.resolveHandle`, since `.test` has no DNS;
- uses atproto's development client, `http://localhost`, with a loopback redirect, so nothing has to be hosted.

**A dev build signs in by itself, through the helper.** It POSTs the authorisation page it would have opened, and the account to sign in as, to `/sign-in`:

```json
{ "url": "http://localhost:2583/oauth/authorize?client_id=…&request_uri=…", "handle": "alice.test" }
```

The helper does what a person would in the browser: signs in, approves, and follows the PDS's redirect back to the app's loopback address. It answers once the app has had the redirect. Everything else is the app's own OAuth code, as in a release build. Signing out and in by hand goes through the browser as usual.

The helper acts as a browser towards the PDS's sign-in page and that page's API, so upgrading the PDS can break it. Its test signs in through it, so `bun run check:all` in `local-pds/` says when it has.

**The helper suggests accounts too,** in place of Bluesky's AppView, which a release build asks as a handle is typed. It answers `GET /xrpc/app.bsky.actor.searchActorsTypeahead?q=` as Bluesky does, with the local PDS's accounts whose handle or name starts with `q`. Each picture is a data URL, so a product shows it without being allowed to load from the PDS. A dev build asks here instead of Bluesky, so what's typed into it never leaves the Mac.

**The iPhone app can't use the development client,** which only allows loopback redirects. Its dev builds sign in with its real `client_id` and custom scheme, and the local PDS fetches the client file from the internet. In the Simulator, use `localhost`, not `127.0.0.1`, which iOS blocks by default.

## Lexicons

The PDS reads every lexicon from `lexicons.test` instead of looking it up through DNS. So a sign-in can ask for the space by name, with `space:is.danny.kitchensink.sink`, and the consent screen calls it "Kitchen Sink", all offline. It keeps a lexicon it has read for five minutes, so a changed lexicon can take that long after a restart to reach the consent screen.

## Checks

`bun run check:all` in `local-pds/` type-checks and formats it, and runs its tests. They start a local PDS of their own, in a temporary folder on free ports, so they never touch the one that's running. CI runs them when `local-pds/` or `lexicons/` change.
