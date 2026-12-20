import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'

import { connectQuit } from '@/lib/before-quit'
import { events, mockCommands, type Settings } from '@/lib/bindings'
import { DEFAULT_SETTINGS } from '@/lib/default-settings'
import { useSettingsStore } from '@/stores/settingsStore'
import { renderWithProviders } from '@/test/render'

import { SettingsDialog } from './SettingsDialog'

const saveSettings =
  vi.fn<(args: { settings: Settings }) => null | Promise<null>>()
const answerQuit = vi.fn()

beforeEach(() => {
  saveSettings.mockReset().mockReturnValue(null)
  answerQuit.mockReset()
  mockCommands({
    saveSettings,
    answerQuit,
    getSettings: () => ({ settings: DEFAULT_SETTINGS, problem: null }),
  })
})

const openSettings = () =>
  renderWithProviders(<SettingsDialog open onOpenChange={() => {}} />)

/** The examples in each save so far. */
const saved = () =>
  saveSettings.mock.calls.map(([{ settings }]) => settings.examples)

it('saves a change at once, and leaves the other settings alone', async () => {
  openSettings()
  await userEvent.click(screen.getByRole('switch', { name: 'Rinse first' }))

  expect(screen.getByRole('switch')).not.toBeChecked()
  expect(saveSettings).toHaveBeenCalledExactlyOnceWith({
    settings: {
      ...DEFAULT_SETTINGS,
      examples: { ...DEFAULT_SETTINGS.examples, rinseFirst: false },
    },
  })
})

it("puts the control back if a change can't be saved", async () => {
  saveSettings.mockImplementation(() =>
    // oxlint-disable-next-line typescript/prefer-promise-reject-errors
    Promise.reject({ kind: 'couldNotSave', message: 'The disk is full' })
  )
  openSettings()
  await userEvent.click(screen.getByRole('switch'))
  await waitFor(() => expect(screen.getByRole('switch')).toBeChecked())
})

it('saves typing once, when the user leaves the field', async () => {
  openSettings()
  const sink = screen.getByRole('textbox', { name: 'Sink' })
  await userEvent.type(sink, ' sink')
  expect(saveSettings).not.toHaveBeenCalled()

  await userEvent.tab()
  expect(saved()).toEqual([
    expect.objectContaining({ sinkName: 'Kitchen sink' }),
  ])
})

it('saves typing if the dialog goes before the user leaves the field', async () => {
  const { unmount } = openSettings()
  await userEvent.type(screen.getByRole('textbox', { name: 'Sink' }), '!')
  unmount()
  expect(useSettingsStore.getState().settings.examples.sinkName).toBe(
    'Kitchen!'
  )
})

it('saves typing before the app quits', async () => {
  const order: string[] = []
  saveSettings.mockImplementation(({ settings }) => {
    order.push(settings.examples.sinkName)
    return null
  })
  answerQuit.mockImplementation(() => order.push('quit'))
  await connectQuit()
  openSettings()
  await userEvent.type(screen.getByRole('textbox', { name: 'Sink' }), '!')

  await events.quitRequested.emit()
  await waitFor(() => expect(order).toEqual(['Kitchen!', 'quit']))
})

it('keeps a number within its limits', async () => {
  openSettings()
  const plates = screen.getByRole('textbox', { name: 'Plates' })
  await userEvent.clear(plates)
  await userEvent.type(plates, '500{Enter}')
  expect(saved()).toEqual([expect.objectContaining({ plates: 99 })])
  expect(plates).toHaveValue('99')
})

it('resets every setting, but asks first', async () => {
  useSettingsStore.setState({
    settings: { ...DEFAULT_SETTINGS, theme: 'dark' },
  })
  openSettings()
  await userEvent.click(screen.getByRole('tab', { name: 'Advanced' }))
  await userEvent.click(screen.getByRole('button', { name: 'Reset…' }))
  expect(saveSettings).not.toHaveBeenCalled()

  await userEvent.click(
    await screen.findByRole('button', { name: 'Reset settings' })
  )
  expect(saveSettings).toHaveBeenCalledExactlyOnceWith({
    settings: DEFAULT_SETTINGS,
  })
})
