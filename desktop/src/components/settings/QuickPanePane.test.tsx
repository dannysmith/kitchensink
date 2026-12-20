import { detectPlatform } from '@tanstack/react-hotkeys'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'

import { mockCommands, type Settings } from '@/lib/bindings'
import { DEFAULT_SETTINGS } from '@/lib/default-settings'
import { useSettingsStore } from '@/stores/settingsStore'
import { renderWithProviders } from '@/test/render'

import { QuickPanePane } from './QuickPanePane'

const MOD = detectPlatform() === 'mac' ? 'Meta' : 'Control'
const saveSettings = vi.fn<(args: { settings: Settings }) => null>()
const saved = () =>
  saveSettings.mock.calls.map(([{ settings }]) => settings.quickPane)

beforeEach(() => {
  saveSettings.mockReset().mockReturnValue(null)
  mockCommands({ saveSettings, defaultQuickPaneShortcut: () => 'Mod+Alt+K' })
})

it('records a new shortcut, which needs more than one key', async () => {
  renderWithProviders(<QuickPanePane />)
  expect(await screen.findByText('K')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Change…' }))
  await userEvent.keyboard('j')
  expect(saveSettings).not.toHaveBeenCalled()

  await userEvent.keyboard(`{Alt>}{${MOD}>}j{/${MOD}}{/Alt}`)
  expect(saved()).toEqual([{ enabled: true, shortcut: 'Mod+Alt+J' }])
})

it('goes back to the default shortcut', async () => {
  useSettingsStore.setState({
    settings: {
      ...DEFAULT_SETTINGS,
      quickPane: { enabled: true, shortcut: 'Mod+Alt+J' },
    },
  })
  renderWithProviders(<QuickPanePane />)
  await userEvent.click(screen.getByRole('button', { name: 'Reset' }))

  expect(saved()).toEqual([{ enabled: true, shortcut: null }])
})
