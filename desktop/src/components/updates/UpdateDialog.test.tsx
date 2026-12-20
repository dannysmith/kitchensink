import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import type { GitHubRelease } from '@/lib/updates'
import { useUpdateStore } from '@/stores/updateStore'
import { nativeUpdater } from '@/test/native'
import { renderWithProviders } from '@/test/render'
import { Dialogs } from '@/windows/main/Dialogs'

/** What GitHub says the releases are */
const releases = (notes: Record<string, string>): GitHubRelease[] =>
  Object.entries(notes).map(([version, body]) => ({
    tag_name: `desktop-v${version}`,
    body,
    draft: false,
    prerelease: false,
  }))

beforeEach(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
    Promise.resolve(
      Response.json(
        releases({
          '1.3.0': '- Filters that **stay put**',
          '1.2.4': '- Fewer crumbs',
          '1.2.3': "- What's installed",
        })
      )
    )
  )
})

afterEach(() => localStorage.clear())

/** As the app does a few seconds after it starts, or Check for Updates… does */
const check = (asked: boolean) =>
  act(() => useUpdateStore.getState().check(asked))

it("says so when it's asked and there's nothing newer", async () => {
  renderWithProviders(<Dialogs />)
  await check(true)
  expect(await screen.findByText("You're up to date")).toBeInTheDocument()
  expect(
    screen.getByText('Kitchen Sink 1.2.3 is the newest version.')
  ).toBeInTheDocument()
})

it('offers an update with what changed since, installs it and restarts', async () => {
  nativeUpdater.available = '1.3.0'
  renderWithProviders(<Dialogs />)
  await check(false)

  expect(
    screen.getByText('Kitchen Sink 1.3.0 is out, and you have 1.2.3.')
  ).toBeInTheDocument()
  // Newest first, and not what's installed already
  const notes = await screen.findAllByRole('listitem')
  expect(notes.map(note => note.textContent)).toEqual([
    'Filters that stay put',
    'Fewer crumbs',
  ])
  expect(screen.getByRole('button', { name: 'Update now' })).toHaveFocus()

  await userEvent.click(screen.getByRole('button', { name: 'Update now' }))
  expect(await screen.findByText('Ready to restart')).toBeInTheDocument()
  expect(nativeUpdater.installed).toBe(true)

  await userEvent.click(screen.getByRole('button', { name: 'Restart now' }))
  expect(nativeUpdater.restarted).toBe(true)
})

it("doesn't offer a skipped version again, unless it's asked", async () => {
  nativeUpdater.available = '1.3.0'
  renderWithProviders(<Dialogs />)
  await check(false)
  await userEvent.click(
    await screen.findByRole('button', { name: 'Skip this version' })
  )
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  await check(false)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  await check(true)
  expect(await screen.findByRole('dialog')).toBeInTheDocument()
})

it("only says a check failed when it's been asked for", async () => {
  nativeUpdater.failure = 'The network is down'
  renderWithProviders(<Dialogs />)
  await check(false)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  await check(true)
  expect(
    await screen.findByText("Couldn't check for updates. The network is down")
  ).toBeInTheDocument()
})

it("still offers the update when the notes can't be read", async () => {
  vi.mocked(fetch).mockImplementation(() =>
    Promise.resolve(new Response(null, { status: 503 }))
  )
  nativeUpdater.available = '1.3.0'
  renderWithProviders(<Dialogs />)
  await check(true)
  expect(
    await screen.findByText("The release notes couldn't be read.")
  ).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Update now' })).toBeEnabled()
})
