# Releases

A release is a tag. `bun run release` makes one, and `.github/workflows/release-desktop.yml` builds signed installers for macOS, Windows and Linux from it into a draft release on GitHub. Its notes are written in the draft, which is then published by hand. Publishing is what tells everything else: installed copies are offered the update, and the website gets a page for it.

## Releasing

```bash
bun run release prepare         # asks which version, offering the next patch
bun run release prepare 1.2.0
```

It works from `main`. It stops if anything's uncommitted, or if the version isn't after the latest release. Then it runs `check:all`, sets the version in `package.json`, `Cargo.toml` and `tauri.conf.json`, and runs `cargo check`, which puts it in `Cargo.lock` too. Last, it shows the git commands that release it and asks before running them: a signed commit, the tag, and a push of both.

Always use it. The installers take their version from `tauri.conf.json` and the app from `Cargo.toml`, and only the script keeps them and the tag the same.

When the workflow has finished, the draft has every installer. Write the notes there, and publish it. The notes are shown in the update dialog and on the website's page for the release, so they're only written once.

## Test builds

```bash
bun run release prerelease "the new filters"
```

This tags the commit as a test build, such as `desktop-v1.2.4-prerelease.1`, and pushes only the tag. The workflow builds and signs it like a release, and publishes it as a prerelease once every platform has built. The words go in its notes.

- **Nothing is committed.** The workflow sets the version as it builds.
- **It's numbered from the patch after the latest release.** `1.2.4-prerelease.1` sorts below `1.2.4`, so the updater offers the tester nothing until 1.2.4 is out, and then moves them onto it.
- **Nobody else is offered it.** The updater, the website's download buttons and its release pages all go by the latest release, which a prerelease never is.
- **It's the real app.** It has the same settings as a release, and replaces the one that's installed. Its title bar says it's a test build.
- **There can't be one before the first release,** because its number comes from that.
- **Delete one with `gh release delete <tag> --cleanup-tag`.** Deleting it on GitHub's page leaves its tag.

## Hotfixes

There's no long-lived release branch. A hotfix is a branch made from the latest release's tag, released from there, and then merged into `main`:

```bash
git switch -c hotfix/1.2.1 desktop-v1.2.0
# fix it and commit
bun run release prepare
```

The script checks the branch is made from the latest release and has nothing else from `main`. Made from an older release, it would leave out everything since. With more from `main`, it would ship what hasn't been released.

## The workflow

| Job | What it does |
| --- | --- |
| `create-release` | Makes one draft, before any build starts. If each build made its own, two could, and split the installers between them |
| `build` | Builds and signs for each platform, and uploads to the draft. Each adds its part of `latest.json`, which the updater reads |
| `finish` | Points `latest.json` at ordinary download addresses, then adds the fixed-name copies, or publishes a test build |

| Platform | Installers | What updates it |
| --- | --- | --- |
| macOS | `.dmg`, universal and notarised | `.app.tar.gz` |
| Windows | `.msi` | The `.msi` |
| Linux | `.AppImage` and `.deb`, built on the oldest Ubuntu GitHub has, so they run on older Linuxes too | The `.AppImage`. A `.deb` updates through the package manager, which asks for a password |

Each update file has a `.sig` beside it. A release also has `kitchensink-desktop-latest.dmg`, `.msi`, `.AppImage` and `.deb`, and `SHA256SUMS` for every installer under both names.

## The updater

Tauri's updater plugin downloads, checks and installs an update. The app decides when to look, and has a dialog of its own: `src/stores/updateStore.ts` runs it, and `src/components/updates/UpdateDialog.tsx` shows each step. The styleguide has every step, which is the way to see them without a release.

- **It looks five seconds after the app starts,** in a release build. It says nothing unless there's an update the user hasn't skipped, and logs a check that fails.
- **Check for Updates…** is in the app menu on a Mac, and under Help elsewhere. It always shows the dialog, even for a skipped version, and says why a check failed. It works in a dev build, which checks against the real releases.
- **The notes come from GitHub's API** when an update's found: every desktop release after the installed version, up to the one offered, newest first. `latest.json` has notes too, but they're what the draft said as it built, before any were written. If the notes can't be read, the update's still offered.
- **HTML in the notes is left out,** so nothing in a release's notes can run in the app.
- **Restart now waits for what quitting waits for,** anything registered with `beforeQuit`.
- **`requireSignedVersion` is on.** Each update's signature includes its version, so a `latest.json` that pairs a new version number with an older file is refused.

The public key is in `tauri.conf.json`. A build that makes installers signs the update files too, so `bun run tauri build` needs the private key in `TAURI_SIGNING_PRIVATE_KEY`, or `--no-sign`, which CI uses. Kitchen Sink Dev's config makes no update files, so its debug builds need neither.

## Only desktop releases are "latest"

The updater reads `releases/latest/download/latest.json`, and the website's buttons link to `releases/latest/download/kitchensink-desktop-latest.*`. A repo has one latest release, so every other product's release workflow sets `make_latest: false`.

A release made by hand on GitHub's page has "Set as the latest release" ticked. Untick it unless the release is the desktop app's, or the updater and the download buttons stop finding it.

## Signing, and the secrets

A release is signed twice, by two things that have nothing to do with each other:

- **The updater's key pair** is this app's own. Each update is signed with the private key, and installed copies only accept one that their public key matches.
- **Apple's Developer ID certificate, and notarisation,** are Danny's, and the same for every app he makes. Without them, macOS won't open the app without a warning.

The workflow reads eight secrets, under Settings → Secrets and variables → Actions. The originals are kept in a password manager, since GitHub never shows one again.

| Secret | What it holds |
| --- | --- |
| `TAURI_SIGNING_PRIVATE_KEY` | The contents of the updater's private key file, which is base64 already |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | The password it was made with |
| `APPLE_CERTIFICATE` | The Developer ID Application certificate, exported as a `.p12`, in base64 |
| `APPLE_CERTIFICATE_PASSWORD` | The password the `.p12` was exported with |
| `APPLE_API_KEY` | The App Store Connect API key's ID, which notarising uses |
| `APPLE_API_ISSUER` | That key's issuer ID |
| `APPLE_API_PRIVATE_KEY` | The contents of that key's `.p8` file |
| `APPLE_TEAM_ID` | The Apple Developer team ID |

They're named as Tauri names what it reads, apart from `APPLE_API_PRIVATE_KEY`, which the workflow writes to a file for Tauri. Danny's other apps call the updater's key `TAURI_PRIVATE_KEY` and that file's contents `APPLE_API_KEY_PATH`: the values are the same.

### Setting it up

1. **Make the updater's key pair:** in `desktop/`, run `bun tauri signer generate -w ~/.tauri/kitchensink-desktop.key`. It asks for a password.
2. **Put the public key it prints** in `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`, and commit it.
3. **Add the eight secrets.** The Apple ones are the same values as in Danny's other apps.
4. **Back up the private key file and its password.** If either is lost, the copies people have installed can never be updated again.

`APPLE_SIGNING_IDENTITY` is written in the workflow, because it isn't a secret: it's the certificate's name as Keychain Access shows it. Without it, the app is signed ad hoc even with the certificate there, and macOS says it's damaged, which looks like a problem with notarising and isn't.

To see whether an installed copy is signed, run `codesign -dvv "/Applications/Kitchen Sink.app"`. A signed one shows `Authority=Developer ID Application: …` and a `TeamIdentifier`. One that isn't shows `Signature=adhoc`.

## Worth knowing

- **A tag runs the workflow from its own commit,** so a branch made long ago builds with an old workflow. `release prerelease` checks the commit's workflow can build test builds.
- **Releases build without CI's Rust cache.** It was built with other settings, and one saved for a tag would never be read again.
- **When a build fails, rerun only what failed,** with `gh run rerun <run id> --failed` or "Re-run failed jobs" on its page. The draft keeps the other builds' files, and `finish` runs once every build has. GitHub is sometimes short of Macs, and a job that gets none fails after about 15 minutes with "The job was not acquired by Runner".
- **Windows' installer only takes a version of numbers,** so a test build's is set to `1.2.4.1` there.
- **Versions are worked out from the tags on GitHub,** not the local ones, which can include tags that were never pushed.
- **Never commit an installer.** It would stay in the history for good. `.gitignore` leaves them all out.
