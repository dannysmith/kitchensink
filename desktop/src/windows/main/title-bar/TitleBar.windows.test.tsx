import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'

import { mockCommands } from '@/lib/bindings'
import { useCommandStore } from '@/stores/commandStore'
import { nativeWindow } from '@/test/native'
import { renderWithProviders } from '@/test/render'

import { TitleBar } from './TitleBar'

// As a dev build is told to look like a platform, before anything reads it
vi.hoisted(() => localStorage.setItem('debug-look-like', 'windows'))

const run = vi.fn()

beforeEach(() => {
  run.mockReset()
  mockCommands({ getAppVersion: () => '1.2.3' })
  useCommandStore
    .getState()
    .setList('test', { quit: { label: 'Quit', group: 'View', run } })
})

it("has the window's controls", async () => {
  renderWithProviders(<TitleBar />)
  for (const name of ['Minimize', 'Maximize', 'Close']) {
    await userEvent.click(screen.getByRole('button', { name }))
  }
  expect(nativeWindow.minimize).toHaveBeenCalledOnce()
  expect(nativeWindow.toggleMaximize).toHaveBeenCalledOnce()
  expect(nativeWindow.close).toHaveBeenCalledOnce()
})

it('has the menu that a Mac has at the top of the screen', async () => {
  renderWithProviders(<TitleBar />)
  await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Quit' }))
  expect(run).toHaveBeenCalledOnce()
})
