// `bun run release`: cuts a release of the desktop app, or tags a test build, by
// pushing a tag that the release workflow builds. See docs/developer/releases.md.
import { readFileSync } from 'node:fs'
import path from 'node:path'

import { $ } from 'bun'

import { CliError, runCli } from '../lib/cli'
import {
  APP_DIR,
  bumpPatch,
  compareReleases,
  latestRelease,
  nextPrereleaseVersion,
  RELEASE,
  setVersion,
  TAG_PREFIX,
  versionOf,
} from './version'

const REPO_URL = 'https://github.com/dannysmith/kitchensink'
const WORKFLOW = '.github/workflows/release-desktop.yml'

/** Runs git in the app's folder, and returns what it printed. */
async function git(...args: string[]): Promise<string> {
  const result = await $`git ${args}`.cwd(APP_DIR).quiet().nothrow()
  if (result.exitCode) {
    throw new CliError(
      `git ${args.join(' ')} failed:\n${result.stderr.toString()}`
    )
  }
  return result.stdout.toString().trim()
}

/** Whether one commit is in another's history. */
const isAncestor = async (commit: string, of: string) =>
  (await $`git merge-base --is-ancestor ${commit} ${of}`.cwd(APP_DIR).nothrow())
    .exitCode === 0

/** The tags on GitHub. Local tags can include ones that were never pushed. */
async function remoteTags(): Promise<string[]> {
  const refs = await git('ls-remote', '--tags', '--refs', 'origin')
  return refs.split('\n').flatMap(line => line.split('refs/tags/')[1] ?? [])
}

async function cleanTree() {
  const changes = await git('status', '--porcelain')
  if (changes) throw new CliError(`Commit or stash these first:\n${changes}`)
}

/** Runs a command where its output can be seen, and stops if it fails. */
async function run(command: string[], dir = APP_DIR) {
  console.log(`\n$ ${command.join(' ')}`)
  await $`${command}`.cwd(dir)
}

/** The version to release: the one given, or what's typed at the prompt. */
function chooseVersion(given: string | undefined, latest: string | undefined) {
  const { version: current } = JSON.parse(
    readFileSync(path.join(APP_DIR, 'package.json'), 'utf8')
  ) as { version: string }
  const version =
    given?.replace(TAG_PREFIX, '') ??
    prompt(`The version is ${current}. Release which?`, bumpPatch(current))
  if (!version || !RELEASE.test(version)) {
    throw new CliError(`A release's version is three numbers, such as 1.2.3`)
  }
  if (latest && compareReleases(version, latest) <= 0) {
    throw new CliError(`${version} isn't after the latest release, ${latest}`)
  }
  return version
}

function warnIfNoUpdater() {
  const config = JSON.parse(
    readFileSync(path.join(APP_DIR, 'src-tauri/tauri.conf.json'), 'utf8')
  ) as {
    bundle?: { createUpdaterArtifacts?: boolean }
    plugins?: { updater?: { pubkey?: string } }
  }
  if (
    !config.bundle?.createUpdaterArtifacts ||
    !config.plugins?.updater?.pubkey
  ) {
    console.warn(
      "\n⚠️  The updater isn't set up, so this release can't update itself. See Signing in docs/developer/releases.md"
    )
  }
}

async function prepare(given: string | undefined) {
  // Releases come from main. Anywhere else is a hotfix branch made from the latest
  // release's tag, which is merged into main afterwards
  const branch = await git('branch', '--show-current')
  if (!branch)
    throw new CliError('Switch to main, or to a hotfix branch, first')
  const onMain = branch === 'main'
  if (!onMain && !confirm(`You're on ${branch}, not main. Is this a hotfix?`)) {
    return
  }
  await cleanTree()

  console.log('Fetching main and the tags…')
  await git('fetch', 'origin', 'main', '--tags')
  const tags = await remoteTags()
  const latest = latestRelease(tags)

  // Built from an older release, a hotfix would leave out everything since. Built
  // from main after the release, it would ship what hasn't been released
  if (!onMain) {
    if (!latest) throw new CliError("There's no release to make a hotfix of")
    const latestTag = `${TAG_PREFIX}${latest}`
    const forkPoint = await git('merge-base', 'HEAD', 'origin/main')
    if (
      !(await isAncestor(latestTag, 'HEAD')) ||
      !(await isAncestor(forkPoint, latestTag))
    ) {
      throw new CliError(
        `${branch} isn't made from ${latestTag}, the latest release. Make a hotfix's branch from it: git switch -c hotfix/<version> ${latestTag}`
      )
    }
  }

  const version = chooseVersion(given, latest)
  const tag = `${TAG_PREFIX}${version}`
  if (tags.includes(tag) || (await git('tag', '--list', tag))) {
    throw new CliError(`${tag} is a tag already`)
  }

  console.log(`\nPreparing ${tag}`)
  await run(['bun', 'run', 'check:all'])
  setVersion(version)
  console.log(`\nSet the version to ${version}`)
  warnIfNoUpdater()
  // Which also puts the version in Cargo.lock
  await run(['cargo', 'check'], path.join(APP_DIR, 'src-tauri'))

  const commands = [
    ['git', 'add', '.'],
    ['git', 'commit', '-S', '-m', `Release ${tag}`],
    ['git', 'tag', '-m', `Release ${tag}`, tag],
    // Only this branch and the new tag, so a stray local tag can't start a build
    ['git', 'push', '--atomic', 'origin', 'HEAD', tag],
  ]
  console.log('\nTo release it:')
  for (const command of commands) console.log(`  ${command.join(' ')}`)
  if (!confirm('\nRun them now?')) {
    console.log('The version is set. Run them when you are ready.')
    return
  }
  for (const command of commands) await run(command)

  console.log(`\n${tag} is building: ${REPO_URL}/actions`)
  console.log(
    `When it's finished, write its notes in the draft and publish it: ${REPO_URL}/releases`
  )
  if (!onMain) {
    console.log(`Then merge ${branch} into main, so the fix is there too.`)
  }
}

async function prerelease(note: string, sign: boolean) {
  await cleanTree()
  // A tag runs the workflow from its own commit, and an older one can't build these
  const marker =
    await $`git grep --quiet -F -e ${'-prerelease.'} HEAD -- ${`:/${WORKFLOW}`}`
      .cwd(APP_DIR)
      .nothrow()
  if (marker.exitCode) {
    throw new CliError(
      `This commit's ${WORKFLOW} can't build test builds. Merge or rebase onto main first`
    )
  }

  const branch = (await git('branch', '--show-current')) || 'detached HEAD'
  const commit = await git('rev-parse', '--short', 'HEAD')
  // From GitHub, so test builds made elsewhere or deleted since are counted rightly
  console.log('Reading the tags on GitHub…')
  const version = nextPrereleaseVersion(await remoteTags())
  const tag = `${TAG_PREFIX}${version}`
  console.log(`\nA test build, ${tag}, of ${branch} at ${commit}`)

  await run(['bun', 'run', 'check:all'])
  if (!confirm(`\nTag and push ${tag}?`)) return

  // The workflow makes the release's name from the first and its notes from the rest
  const notes = [
    `A test build of \`${branch}\` at ${commit}. It's built and signed like a release, but isn't one.`,
    note,
    "Installing it replaces your copy of Kitchen Sink, and keeps your settings. When the next release is out, it'll offer to update you to it.",
  ].filter(Boolean)
  await run([
    'git',
    'tag',
    ...(sign ? [] : ['--no-sign']),
    '-m',
    `Test build ${version} (${branch})`,
    ...notes.flatMap(paragraph => ['-m', paragraph]),
    tag,
  ])
  await run(['git', 'push', 'origin', `refs/tags/${tag}`])

  console.log(`\n${tag} is building: ${REPO_URL}/actions`)
  console.log(
    `It's published once every platform has built: ${REPO_URL}/releases/tag/${tag}`
  )
  console.log(
    `Delete it when you've finished with it: gh release delete ${tag} --cleanup-tag`
  )
}

await runCli('bun run release', [
  {
    title: 'Releasing',
    commands: [
      {
        usage: 'prepare [version]',
        help: 'Checks everything, sets the version, then offers to commit, tag and push it.\nFrom main, or from a hotfix branch made from the latest release',
        async run([version, ...rest]) {
          if (rest.length)
            throw new CliError('prepare takes one version at most')
          await prepare(version)
        },
      },
      {
        usage: 'prerelease [what to test]',
        help: "Tags this commit as a test build and pushes the tag. It's published as\na prerelease, and nobody on a release is offered it",
        switches: { 'no-sign': "don't sign the tag" },
        async run(words, flags) {
          await prerelease(words.join(' ').trim(), !flags['no-sign'])
        },
      },
    ],
  },
  {
    title: 'For the release workflow',
    commands: [
      {
        usage: 'set-version <tag>',
        help: "Sets the version a tag is for in package.json, Cargo.toml and\ntauri.conf.json. Test builds' versions are never committed, so it's set here",
        run([tag = '']) {
          const version = versionOf(tag)
          if (!version)
            throw new CliError(`${tag} isn't a desktop release's tag`)
          setVersion(version)
          console.log(`Set the version to ${version}`)
        },
      },
    ],
  },
])
