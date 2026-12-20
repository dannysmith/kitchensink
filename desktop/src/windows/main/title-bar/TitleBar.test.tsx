import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PanelLeftIcon } from 'lucide-react'
import { beforeEach, expect, it, vi } from 'vitest'

import { mockCommands } from '@/lib/bindings'
import { useCommandStore } from '@/stores/commandStore'
import { renderWithProviders } from '@/test/render'

import { TitleBar } from './TitleBar'

// As a dev build is told to look like a platform, before anything reads it
vi.hoisted(() => localStorage.setItem('debug-look-like', 'mac'))

const run = vi.fn()

beforeEach(() => {
  run.mockReset()
  mockCommands({ getAppVersion: () => '1.2.3' })
  const group = 'View'
  useCommandStore.getState().setList('test', {
    'toggle-left-sidebar': {
      label: 'Hide Left Sidebar',
      group,
      icon: PanelLeftIcon,
      run,
    },
  })
})

it('has a button for a command, which leaves focus where it was', async () => {
  renderWithProviders(
    <>
      <TitleBar />
      <input />
    </>
  )
  const field = screen.getByRole('textbox')
  field.focus()

  await userEvent.click(
    screen.getByRole('button', { name: 'Hide Left Sidebar' })
  )
  expect(run).toHaveBeenCalledOnce()
  expect(field).toHaveFocus()
  expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
})

it("says when it's a test build, and what it's a build of", async () => {
  mockCommands({ getAppVersion: () => '1.2.4-prerelease.1' })
  renderWithProviders(<TitleBar />)
  expect(
    await screen.findByText('Test build 1.2.4-prerelease.1')
  ).toBeInTheDocument()
})
