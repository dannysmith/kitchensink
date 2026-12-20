// What the update dialog needs besides Tauri's updater: the release notes, which are
// read from GitHub when an update's found. `updateStore` uses these.

const RELEASES = 'https://api.github.com/repos/dannysmith/kitchensink/releases'
/** Each release's tag is this and its version, as in `scripts/release/version.ts` */
const TAG_PREFIX = 'desktop-v'

/** A release as GitHub's API describes it, with only what's used here */
export interface GitHubRelease {
  tag_name: string
  body: string | null
  draft: boolean
  prerelease: boolean
}

/**
 * A version as numbers that sort as versions do. A test build, `1.2.4-prerelease.1`,
 * comes before the release it leads up to, so it ends in its number where a release
 * ends in infinity.
 */
function parseVersion(version: string): number[] | undefined {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-prerelease\.(\d+))?$/.exec(version)
  if (!match) return undefined
  const [, major, minor, patch, prerelease] = match
  return [major, minor, patch, prerelease ?? Infinity].map(Number)
}

/** Below zero if `a` is the earlier version, and above zero if it's the later one */
function compare(a: number[], b: number[]): number {
  for (const [i, number] of a.entries()) {
    if (number !== b[i]) return number - b[i]!
  }
  return 0
}

/**
 * The notes of each release after the version that's installed, up to and including
 * the one being offered, newest first. Other products' releases, drafts and test
 * builds are left out, and so are releases without notes.
 */
export function notesBetween(
  releases: GitHubRelease[],
  installed: string,
  offered: string
): string[] {
  const [from, to] = [installed, offered].map(parseVersion)
  if (!from || !to) return []
  return releases
    .flatMap(release => {
      if (release.draft || release.prerelease) return []
      if (!release.tag_name.startsWith(TAG_PREFIX)) return []
      const version = parseVersion(release.tag_name.slice(TAG_PREFIX.length))
      const notes = release.body?.trim()
      if (!version || !notes) return []
      return compare(version, from) > 0 && compare(version, to) <= 0
        ? [{ version, notes }]
        : []
    })
    .sort((a, b) => compare(b.version, a.version))
    .map(({ notes }) => notes)
}

/** The notes between two versions, as Markdown, read from GitHub. */
export async function fetchReleaseNotes(
  installed: string,
  offered: string
): Promise<string[]> {
  const from = parseVersion(installed)
  const releases: GitHubRelease[] = []
  // Newest first, and other products' are among them, so read until one is no newer
  // than what's installed
  for (let page = 1; page <= 10; page++) {
    const response = await fetch(`${RELEASES}?per_page=100&page=${page}`, {
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`)
    const batch = (await response.json()) as GitHubRelease[]
    releases.push(...batch)
    const reachedInstalled = batch.some(({ tag_name }) => {
      const version = tag_name.startsWith(TAG_PREFIX)
        ? parseVersion(tag_name.slice(TAG_PREFIX.length))
        : undefined
      return from && version && compare(version, from) <= 0
    })
    if (batch.length < 100 || reachedInstalled) break
  }
  return notesBetween(releases, installed, offered)
}
