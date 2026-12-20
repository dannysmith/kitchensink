import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PanelLeftIcon } from 'lucide-react'
import { beforeEach, expect, it, vi } from 'vitest'

import { mockCommands } from '@/lib/bindings'
import { useCommandStore } from '@/stores/commandStore'
import { renderWithProviders } from '@/test/render'

import { TitleBar } from './TitleBar'

const platform = vi.hoisted(() => ({ PLATFORM: 'mac' }))
vi.mock('@/lib/platform', () => platform)
vi.mock('@/hooks/useWindowShape', () => ({
  useWindowShape: () => ({ fullScreen: false, maximized: false }),
}))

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
    quit: { label: 'Quit', group, run },
  })
})

it('has a button for a command, which leaves focus where it was', async () => {
  platform.PLATFORM = 'mac'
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

it("has the window's controls and a menu on Windows", async () => {
  platform.PLATFORM = 'windows'
  renderWithProviders(<TitleBar />)
  for (const name of ['Minimize', 'Maximize', 'Close']) {
    expect(screen.getByRole('button', { name })).toBeInTheDocument()
  }

  await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Quit' }))
  expect(run).toHaveBeenCalledOnce()
})
