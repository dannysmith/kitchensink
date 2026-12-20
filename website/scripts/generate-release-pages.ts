/**
 * Writes a page in src/content/docs/releases/ for each published release that hasn't
 * one yet, with its notes from GitHub. A page that's there is never touched, so it can
 * be edited by hand, and running this again does nothing. Each product that releases
 * on GitHub has a source below.
 *
 * Pages are `.md`, not `.mdx`, so the notes can have anything GitHub allows in them,
 * such as braces, without breaking the build.
 *
 *   bun run release-pages [--dry-run]
 *
 * `.github/workflows/publish-release-notes.yml` runs it, with a token. It uses only
 * what bun has built in, so nothing has to be installed first.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const REPO = 'dannysmith/kitchensink'
const PAGES = path.join(import.meta.dirname, '../src/content/docs/releases')

interface Source {
  /** As in `content.config.ts`: the folder it's built from */
  product: 'desktop' | 'cli'
  /** For the page's title */
  name: string
  /** A release's tag is this and its version */
  tagPrefix: string
}

const SOURCES: Source[] = [
  { product: 'desktop', name: 'Desktop app', tagPrefix: 'desktop-v' },
  { product: 'cli', name: 'Command line', tagPrefix: 'cli-v' },
]

interface Release {
  tag_name: string
  html_url: string
  published_at: string | null
  body: string | null
  draft: boolean
  prerelease: boolean
}

/** Every release in the repo. */
async function fetchReleases(): Promise<Release[]> {
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN
  const releases: Release[] = []
  for (let page = 1; ; page++) {
    const response = await fetch(
      `https://api.github.com/repos/${REPO}/releases?per_page=100&page=${page}`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      }
    )
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`)
    const batch = (await response.json()) as Release[]
    releases.push(...batch)
    if (batch.length < 100) return releases
  }
}

function page(source: Source, version: string, release: Release): string {
  const title = `${source.name} ${version}`
  const notes = release.body?.trim()
  return [
    '---',
    // Quoted as JSON is, which YAML reads the same way
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(`What changed in Kitchen Sink's ${source.name.toLowerCase()} ${version}`)}`,
    `date: ${(release.published_at ?? new Date().toISOString()).slice(0, 10)}`,
    `product: ${source.product}`,
    '---',
    '',
    ...(notes ? [notes, ''] : []),
    `[See it on GitHub](${release.html_url}), with its downloads.`,
    '',
  ].join('\n')
}

const dryRun = process.argv.includes('--dry-run')
let written = 0

for (const release of await fetchReleases()) {
  if (release.draft || release.prerelease) continue
  const source = SOURCES.find(({ tagPrefix }) =>
    release.tag_name.startsWith(tagPrefix)
  )
  if (!source) continue

  const version = release.tag_name.slice(source.tagPrefix.length)
  const name = `${source.product}-${version}`
  if (['.md', '.mdx'].some(ext => existsSync(path.join(PAGES, name + ext)))) {
    continue
  }
  if (!dryRun) {
    mkdirSync(PAGES, { recursive: true })
    writeFileSync(
      path.join(PAGES, `${name}.md`),
      page(source, version, release)
    )
  }
  console.log(`${dryRun ? 'Would write' : 'Wrote'} ${name}.md`)
  written++
}

console.log(`${written} new release page${written === 1 ? '' : 's'}`)
