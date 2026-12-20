import { error as logError } from '@tauri-apps/plugin-log'
import { expect, it, vi } from 'vitest'

import { events, mockCommands, type Settings } from '@/lib/bindings'
import { DEFAULT_SETTINGS } from '@/lib/default-settings'
import { toast } from '@/lib/toast'

import { connectSettings, useSettingsStore } from './settingsStore'

const { getState } = useSettingsStore
const dark: Settings = { ...DEFAULT_SETTINGS, theme: 'dark' }
const light: Settings = { ...DEFAULT_SETTINGS, theme: 'light' }

/** Fails as a command does. Rust's errors aren't `Error`s. */
const fail = () =>
  // oxlint-disable-next-line typescript/prefer-promise-reject-errors
  Promise.reject({ kind: 'couldNotSave', message: 'The disk is full' })

it('shows a change at once, and then saves it', async () => {
  const saveSettings = vi.fn(() => null)
  mockCommands({ saveSettings })

  const saved = getState().change({ theme: 'dark' })
  expect(getState().settings).toEqual(dark)
  expect(saveSettings).not.toHaveBeenCalled()

  await saved
  expect(saveSettings).toHaveBeenCalledExactlyOnceWith({ settings: dark })
})

it('goes back to what Rust has if saving fails, and says why', async () => {
  const toastSpy = vi.spyOn(toast, 'error')
  mockCommands({
    saveSettings: fail,
    getSettings: () => ({ settings: light, problem: null }),
  })

  await getState().change({ theme: 'dark' })
  expect(getState().settings).toEqual(light)
  expect(toastSpy).toHaveBeenCalledWith(
    "Couldn't save your settings",
    expect.objectContaining({ description: 'The disk is full' })
  )
  expect(logError).toHaveBeenCalled()
})

it('saves quick changes in order, and keeps the last if an earlier one fails', async () => {
  const saveSettings = vi
    .fn<(args: { settings: Settings }) => null | Promise<null>>(() => null)
    .mockImplementationOnce(fail)
  mockCommands({ saveSettings })

  void getState().change({ theme: 'dark' })
  await getState().change({ theme: 'light' })
  expect(saveSettings.mock.calls).toEqual([
    [{ settings: dark }],
    [{ settings: light }],
  ])
  expect(getState().settings).toEqual(light)
})

it("starts with Rust's settings and follows other windows' changes", async () => {
  mockCommands({ getSettings: () => ({ settings: dark, problem: null }) })
  await connectSettings()
  expect(getState().settings).toEqual(dark)

  await events.settingsChanged.emit(light)
  expect(getState().settings).toEqual(light)
})

it('uses the defaults if there are no settings to be had', async () => {
  await connectSettings()
  expect(getState().settings).toEqual(DEFAULT_SETTINGS)
})
