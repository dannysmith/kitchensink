import { detectPlatform } from '@tanstack/react-hotkeys'
import { renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { Providers } from '@/components/Providers'
import { useAppCommands } from '@/hooks/useAppCommands'
import { dishCommands } from '@/lib/dishes'
import { useCommandStore } from '@/stores/commandStore'
import { useUiStore } from '@/stores/uiStore'
import { renderWithProviders } from '@/test/render'

import { Commands } from './Commands'
import { Dialogs } from './Dialogs'

const renderWindow = () =>
  renderWithProviders(
    <>
      <Commands />
      <Dialogs />
    </>
  )

const MOD = detectPlatform() === 'mac' ? 'Meta' : 'Control'
const press = (key: string) => userEvent.keyboard(`{${MOD}>}${key}{/${MOD}}`)
const { sidebars } = useUiStore.getState()

it('finds a command by typing, and runs it', async () => {
  renderWindow()
  await press('k')
  await userEvent.type(await screen.findByRole('combobox'), 'right side{Enter}')

  expect(useUiStore.getState().sidebars).toEqual({ ...sidebars, right: false })
  expect(useUiStore.getState().dialog).toBeNull()
})

it('closes the palette with the shortcut that opened it', async () => {
  renderWindow()
  await press('k')
  expect(await screen.findByRole('combobox')).toHaveFocus()
  await press('k')
  expect(useUiStore.getState().dialog).toBeNull()
})

it('runs a command from its shortcut, and says what it would do next', async () => {
  renderWindow()
  await press('1')
  expect(useUiStore.getState().sidebars).toEqual({ ...sidebars, left: false })

  await press('k')
  expect(
    await screen.findByRole('option', { name: /Show Left Sidebar/ })
  ).toBeInTheDocument()
})

it("keeps a command that can't be run out of reach", async () => {
  const run = vi.fn()
  renderWindow()
  useCommandStore.getState().setList('test', {
    'smash-plate': {
      label: 'Smash a Plate',
      group: 'View',
      shortcut: 'Mod+J',
      enabled: false,
      run,
    },
  })
  await press('j')
  expect(run).not.toHaveBeenCalled()

  await press('k')
  await screen.findByRole('option', { name: /Left Sidebar/ })
  expect(screen.queryByText('Smash a Plate')).not.toBeInTheDocument()
})

it('gives no two commands the same shortcut', () => {
  const { result } = renderHook(() => useAppCommands(), { wrapper: Providers })
  const dish = { id: '1', text: '', createdAt: 0, done: false, via: '' }
  const all = { ...result.current, ...dishCommands(dish) }
  const shortcuts = Object.values(all).flatMap(command =>
    'shortcut' in command ? command.shortcut : []
  )
  expect(new Set(shortcuts).size).toBe(shortcuts.length)
})
