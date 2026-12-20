// What a desktop release's version is, and where it's written, for `cli.ts` and the
// release workflow. Nothing here needs Bun, so Vitest can test it.
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

/** The desktop app's folder, which has every file that holds its version */
export const APP_DIR = path.join(import.meta.dirname, '../..')

/** A release's tag is this and its version, such as `desktop-v1.2.3` */
export const TAG_PREFIX = 'desktop-v'

/** What a test build's version has after the release it leads up to: `1.2.4-prerelease.1` */
const PRERELEASE = '-prerelease.'

/** A release's version, which has no more than three numbers */
export const RELEASE = /^\d+\.\d+\.\d+$/

/** `1.2.3` → `1.2.4` */
export function bumpPatch(version: string): string {
  const [major, minor, patch] = version.split('.')
  return `${major}.${minor}.${Number(patch) + 1}`
}

/** Below zero if `a` is the earlier release, above zero if it's the later one */
export function compareReleases(a: string, b: string): number {
  const [x, y] = [a, b].map(version => version.split('.').map(Number))
  return x![0]! - y![0]! || x![1]! - y![1]! || x![2]! - y![2]!
}

/** The version a tag is for, or nothing if it belongs to another product */
export function versionOf(tag: string): string | undefined {
  return tag.startsWith(TAG_PREFIX) ? tag.slice(TAG_PREFIX.length) : undefined
}

/** The newest release among the repo's tags, not counting test builds */
export function latestRelease(tags: string[]): string | undefined {
  return tags
    .flatMap(tag => versionOf(tag) ?? [])
    .filter(version => RELEASE.test(version))
    .sort(compareReleases)
    .at(-1)
}

/**
 * The next test build's version: the patch after the latest release, numbered after
 * any test builds of it there are already. It sorts below that patch, so the updater
 * moves the tester onto it once it's released, and offers them nothing until then.
 */
export function nextPrereleaseVersion(tags: string[]): string {
  const latest = latestRelease(tags)
  if (!latest) {
    throw new Error(
      "There's no release yet, and a test build's version is worked out from the last one"
    )
  }
  const base = `${bumpPatch(latest)}${PRERELEASE}`
  const numbers = tags
    .flatMap(tag => versionOf(tag) ?? [])
    .filter(version => version.startsWith(base))
    .map(version => Number(version.slice(base.length)))
    .filter(Number.isInteger)
  return `${base}${Math.max(0, ...numbers) + 1}`
}

/**
 * The version Windows' installer gets: `1.2.4-prerelease.3` → `1.2.4.3`. WiX only
 * takes numbers.
 */
export function wixVersion(version: string): string {
  const match = /^(\d+\.\d+\.\d+)-prerelease\.(\d+)$/.exec(version)
  if (!match)
    throw new Error(`Windows' installer can't have ${version} as a version`)
  return `${match[1]}.${match[2]}`
}

/**
 * Sets the version in `package.json`, `Cargo.toml` and `tauri.conf.json`. The
 * installers take theirs from `tauri.conf.json`, and the app from `Cargo.toml`. A
 * test build's also goes in the Windows installer's settings.
 */
export function setVersion(version: string, dir = APP_DIR) {
  // Only the version changes, so the files stay as the formatter left them
  const replaceFirst = (file: string, pattern: RegExp, line: string) => {
    const filePath = path.join(dir, file)
    const contents = readFileSync(filePath, 'utf8')
    if (!pattern.test(contents)) throw new Error(`${file} has no version`)
    writeFileSync(filePath, contents.replace(pattern, line))
  }
  replaceFirst('package.json', /"version": "[^"]*"/, `"version": "${version}"`)
  // The first is the package's own
  replaceFirst(
    'src-tauri/Cargo.toml',
    /^version = "[^"]*"/m,
    `version = "${version}"`
  )
  replaceFirst(
    'src-tauri/tauri.conf.json',
    /"version": "[^"]*"/,
    `"version": "${version}"`
  )

  if (RELEASE.test(version)) return
  // Never committed, so it doesn't matter how it's laid out
  const configPath = path.join(dir, 'src-tauri/tauri.conf.json')
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as {
    bundle: { windows?: { wix?: object } }
  }
  const { windows } = config.bundle
  config.bundle.windows = {
    ...windows,
    wix: { ...windows?.wix, version: wixVersion(version) },
  }
  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`)
}
