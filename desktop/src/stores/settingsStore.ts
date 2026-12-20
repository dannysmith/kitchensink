import { create } from 'zustand'

import { beforeQuit } from '@/lib/before-quit'
import {
  commands,
  events,
  type LoadedSettings,
  type Settings,
} from '@/lib/bindings'
import { DEFAULT_SETTINGS } from '@/lib/default-settings'
import { logCaught } from '@/lib/log-uncaught'
import { toastError } from '@/lib/toast'

/** The settings that hold a group of others */
type Group = {
  [Key in keyof Settings]: Settings[Key] extends object ? Key : never
}[keyof Settings]

interface SettingsActions {
  /** Changes some settings, at once, and then saves them. */
  change: (changes: Partial<Settings>) => Promise<void>
  /** Changes some of the settings in a group, such as `quickPane`. */
  changeGroup: <G extends Group>(
    group: G,
    changes: Partial<Settings[G]>
  ) => Promise<void>
}

/** This window's copy of the settings, which Rust holds and keeps in a file. */
export const useSettingsStore = create<LoadedSettings & SettingsActions>(
  (set, get) => ({
    settings: DEFAULT_SETTINGS,
    problem: null,

    change(changes) {
      const settings = { ...get().settings, ...changes }
      set({ settings })
      saving = saving.then(() => save(settings))
      return saving
    },
    changeGroup(group, changes) {
      return get().change({ [group]: { ...get().settings[group], ...changes } })
    },
  })
)

/** Saves go one at a time, so the file ends up with the last of them. */
let saving = Promise.resolve()

async function save(settings: Settings) {
  try {
    await commands.saveSettings(settings)
  } catch (error) {
    toastError("Couldn't save your settings", error)
    // Goes back to what's in the file, unless there's been another change since,
    // which is about to be saved too
    if (useSettingsStore.getState().settings === settings) {
      useSettingsStore.setState(await commands.getSettings())
    }
  }
}

beforeQuit(() => saving)

/** Gets the settings from Rust, and from then on, what other windows change. */
export async function connectSettings() {
  try {
    useSettingsStore.setState(await commands.getSettings())
    await events.settingsChanged.listen(({ payload }) => {
      useSettingsStore.setState({ settings: payload })
    })
  } catch (error) {
    // The defaults will do. It happens in a browser, where the styleguide can be open
    logCaught("Couldn't get the settings", error)
  }
}
