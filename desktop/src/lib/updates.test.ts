import { expect, it } from 'vitest'

import { type GitHubRelease, notesBetween } from './updates'

const release = (
  tag_name: string,
  body: string | null,
  changes: Partial<GitHubRelease> = {}
): GitHubRelease => ({
  tag_name,
  body,
  draft: false,
  prerelease: false,
  ...changes,
})

it('has the notes of each release after the installed one, up to the offered one, newest first', () => {
  const releases = [
    release('desktop-v1.0.6', 'Notes for 1.0.6'),
    release('desktop-v1.0.5', 'Notes for 1.0.5'),
    release('desktop-v1.1.0', 'Notes for 1.1.0'),
    release('desktop-v1.1.1', 'Notes for 1.1.1'),
    release('desktop-v1.0.10', 'Notes for 1.0.10'),
  ]
  expect(notesBetween(releases, '1.0.5', '1.1.0')).toEqual([
    'Notes for 1.1.0',
    'Notes for 1.0.10',
    'Notes for 1.0.6',
  ])
})

it('leaves out other products, drafts, test builds and releases with no notes', () => {
  const releases = [
    release('desktop-v1.0.1', 'Notes for 1.0.1'),
    release('cli-v1.0.1', 'The CLI'),
    release('desktop-v1.0.2', 'A draft', { draft: true }),
    release('desktop-v1.0.3-prerelease.1', 'A test build', {
      prerelease: true,
    }),
    release('desktop-v1.0.3', '  \n'),
    release('desktop-v1.0.4', null),
  ]
  expect(notesBetween(releases, '1.0.0', '1.0.4')).toEqual(['Notes for 1.0.1'])
})

it('includes the release a test build leads up to', () => {
  const releases = [
    release('desktop-v1.0.20', 'Notes for 1.0.20'),
    release('desktop-v1.0.21', 'Notes for 1.0.21'),
  ]
  expect(notesBetween(releases, '1.0.21-prerelease.2', '1.0.21')).toEqual([
    'Notes for 1.0.21',
  ])
})
