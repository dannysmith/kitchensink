# atproto

How the desktop app signs in with an atproto account, and keeps the session. The lexicons and the local PDS are shared by every product, and have docs of their own at the top: `docs/developer/lexicons.md` and `docs/developer/local-pds.md`.

## The shape

The app is a public OAuth client: there's no server of its own, so it can't keep a secret. Rust does all of it, in `src-tauri/src/atproto/`. The page only asks who's signed in, which accounts to suggest as a handle is typed, and to sign in or out.

- **Why Rust:** a refresh token works once, and using it twice ends the session. Rust is one process, so one client owns the session and refreshes it, however many windows there are. The session goes in the keychain without ever reaching the page.
- **The library is atrium,** `atrium-oauth` and `atrium-api`. Its own HTTP client is off, because it's another reqwest on the system's TLS. It uses the app's reqwest on rustls instead (`http.rs`).

| File | What's in it |
| --- | --- |
| `mod.rs` | `Atproto`, which Tauri manages: signing in and out, and who's signed in |
| `network.rs` | Where each kind of build signs in, as what client, and how handles are found |
| `loopback.rs` | Where the browser comes back to |
| `store.rs` | Where the session is kept |
| `profile.rs` | The account's name and picture |
| `suggestions.rs` | Accounts to suggest as a handle is typed |
| `http.rs` | The HTTP client atrium uses, and XRPC addresses |

## Signing in

1. The user types their handle in Settings → Account, or chooses their account from those suggested as they type. The Sign In… command opens it.
2. Rust listens on a free port on 127.0.0.1, and makes a client whose redirect has that port.
3. atrium finds the account's PDS and the server it signs in through, and sends the request.
4. The app opens the sign-in page in the user's browser. They sign in there and approve.
5. The browser comes back to the port, where a page says it can be closed, and the app comes to the front.
6. atrium swaps the code for the session, and writes it to the store. From then on the app's own client, the only one that refreshes, takes it from there.

A sign-in gives up after ten minutes. The pane's Cancel stops it, and so does starting another. The app never signs in inside its own window: a native app has to use the browser.

## Each kind of build

| Build | Its `client_id` | Signs in to |
| --- | --- | --- |
| Release and test | `https://kitchensink.danny.is/oauth/desktop.json` | Any account, its handle found through DNS |
| Dev | `http://localhost?…`, atproto's development client | Only the local PDS's accounts, such as `alice.test` |

**The release build's file** is `website/public/oauth/desktop.json`, and a Rust test checks it says what the app does. The user's PDS fetches it when they sign in, so the website must have the current one before a release needs it. It registers the redirect without a port, so the server accepts any.

**A dev build never signs in to a real account.** It finds handles and DIDs through the local PDS, and refuses any handle that isn't one of its `.test` ones. When it starts with no one signed in, it signs itself in as `alice.test`, through the real flow, with the local PDS's helper doing the browser's part. If the local PDS isn't running, the log says to start it. Signing in by hand goes through the browser, as in a release build.

**The scope** is `atproto space:is.danny.kitchensink.sink?manage=create`: everything in the user's own space of dishes, and making it when it's missing. The space type is published, so the consent screen says "Kitchen Sink".

## The session

- **Kept in memory,** and between launches in the system's keychain. A dev build keeps it in `atproto-session.json` in its data folder instead, because the keychain would ask for a password after every rebuild.
- **Written down before atrium uses it,** because the refresh token it replaces is already dead. Writes go one at a time, and one that changes nothing is skipped.
- **It ends two weeks after signing in,** however often it's refreshed. That's what a public client gets. The access token lasts about an hour, and atrium refreshes it when the PDS turns it down.
- **Signing out** ends the session on the server, and forgets it here. Offline, it's forgotten all the same.
- **On Windows,** a keychain entry holds at most 2,560 bytes. A session is about half that, kept as bytes rather than as a password, which Windows would store at twice the size.

## The account

Its handle, name and picture are public, so they're read from its PDS as anyone could read them: `describeRepo`, and the `app.bsky.actor.profile` record. The picture reaches the page as a data URL, so the page fetches nothing. Offline, there's only the account's DID until they can be read.

## Suggestions

As a handle is typed, the sign-in form suggests accounts with their picture, name and handle, as most atproto apps do. A PDS only knows its own accounts, so they come from Bluesky's AppView: `app.bsky.actor.searchActorsTypeahead` on `https://public.api.bsky.app`, which needs no sign-in and knows every account with a Bluesky profile.

- **What's typed goes to Bluesky** each time typing pauses, before anyone has signed in. Nothing else the app does goes there.
- **Choosing one only fills it in.** Enter or Sign In then signs in with it, as with a typed handle.
- **They're only a help.** If Bluesky can't be reached there are none, and the log says why. Signing in doesn't need them.
- **Their pictures are links to Bluesky's servers,** `cdn.bsky.app`, which the content security policy allows.
- **A dev build asks the local PDS's helper,** which answers the same request with the local accounts. So what's typed into a dev build never leaves the Mac.

## What to know about atrium

- **Never wrap an atrium call in a timeout or `select!`.** Run it with `spawned`, in `mod.rs`. A call that's dropped part-way can leave every later lookup of that server waiting until the app restarts ([atrium#359](https://github.com/atrium-rs/atrium/issues/359)).
- **It refreshes only when the PDS turns a token down and the token's time is up.** If the refresh fails, it doesn't say so: the call fails as it did before.
- **It expects a revocation to be answered with 204,** but the reference PDS answers 200, as the RFC says. Signing out takes that as the success it is.
- **Its `Datetime` refuses time zones behind UTC,** such as `-10:00`. Dishes are checked with the app's own (`dishes/record.rs`).
