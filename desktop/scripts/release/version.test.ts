import { copyFileSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  APP_DIR,
  bumpPatch,
  latestRelease,
  nextPrereleaseVersion,
  setVersion,
  wixVersion,
} from './version'

it('bumps the patch number', () => {
  expect(bumpPatch('1.0.9')).toBe('1.0.10')
})

describe('latestRelease', () => {
  it('is the highest release, compared as numbers', () => {
    expect(
      latestRelease(['desktop-v1.0.9', 'desktop-v1.1.0', 'desktop-v1.0.10'])
    ).toBe('1.1.0')
  })

  it("leaves out test builds and other products' releases", () => {
    expect(
      latestRelease([
        'desktop-v0.1.0',
        'desktop-v0.1.1-prerelease.1',
        'cli-v2.0.0',
        'v9.9.9',
      ])
    ).toBe('0.1.0')
  })

  it("is nothing when there's been no release", () => {
    expect(latestRelease(['cli-v1.0.0'])).toBeUndefined()
  })
})

describe('nextPrereleaseVersion', () => {
  it('is the first test build of the patch after the latest release', () => {
    expect(nextPrereleaseVersion(['desktop-v0.1.0', 'desktop-v0.0.9'])).toBe(
      '0.1.1-prerelease.1'
    )
  })

  it("is numbered after that patch's test builds, and no one else's", () => {
    expect(
      nextPrereleaseVersion([
        'desktop-v0.1.0',
        'desktop-v0.1.1-prerelease.1',
        'desktop-v0.1.1-prerelease.4',
        'desktop-v0.1.0-prerelease.9',
        'cli-v0.1.1-prerelease.7',
      ])
    ).toBe('0.1.1-prerelease.5')
  })

  it("can't be worked out before the first release", () => {
    expect(() =>
      nextPrereleaseVersion(['desktop-v0.0.1-prerelease.1'])
    ).toThrow("There's no release yet")
  })
})

describe('wixVersion', () => {
  it("puts the test build's number fourth", () => {
    expect(wixVersion('0.1.1-prerelease.3')).toBe('0.1.1.3')
  })

  it("refuses a version that isn't a test build's", () => {
    expect(() => wixVersion('0.1.1')).toThrow()
  })
})

describe('setVersion', () => {
  /** A copy of the files that hold the version, as they are now */
  function copyOfTheApp() {
    const dir = mkdtempSync(path.join(tmpdir(), 'release-'))
    mkdirSync(path.join(dir, 'src-tauri'))
    for (const file of [
      'package.json',
      'src-tauri/Cargo.toml',
      'src-tauri/tauri.conf.json',
    ]) {
      copyFileSync(path.join(APP_DIR, file), path.join(dir, file))
    }
    const read = (file: string) => readFileSync(path.join(dir, file), 'utf8')
    return { dir, read }
  }

  it('changes the version in each file, and nothing else', () => {
    const { dir, read } = copyOfTheApp()
    const before = ['package.json', 'src-tauri/tauri.conf.json'].map(read)
    const cargoBefore = read('src-tauri/Cargo.toml')

    setVersion('1.2.3', dir)

    const version = (json: string) =>
      (JSON.parse(json) as { version: string }).version
    expect(version(read('package.json'))).toBe('1.2.3')
    expect(version(read('src-tauri/tauri.conf.json'))).toBe('1.2.3')
    expect(read('src-tauri/Cargo.toml')).toMatch(/^version = "1\.2\.3"$/m)

    // Put back, the files are as they were
    const old = version(before[0]!)
    setVersion(old, dir)
    expect(read('package.json')).toBe(before[0])
    expect(read('src-tauri/tauri.conf.json')).toBe(before[1])
    expect(read('src-tauri/Cargo.toml')).toBe(cargoBefore)
  })

  it("gives a test build's Windows installer a version of numbers", () => {
    const { dir, read } = copyOfTheApp()
    setVersion('0.1.1-prerelease.3', dir)
    const config = JSON.parse(read('src-tauri/tauri.conf.json')) as {
      version: string
      bundle: { windows: { wix: { version: string } } }
    }
    expect(config.version).toBe('0.1.1-prerelease.3')
    expect(config.bundle.windows.wix.version).toBe('0.1.1.3')
  })
})
