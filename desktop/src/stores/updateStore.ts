import { getVersion } from '@tauri-apps/api/app'
import { info } from '@tauri-apps/plugin-log'
import { relaunch } from '@tauri-apps/plugin-process'
import { check, type Update } from '@tauri-apps/plugin-updater'
import { create } from 'zustand'

import { finishBeforeQuitting } from '@/lib/before-quit'
import { toAppError } from '@/lib/errors'
import { logCaught } from '@/lib/log-uncaught'
import { fetchReleaseNotes } from '@/lib/updates'

import { useUiStore } from './uiStore'

/** Where the update dialog is up to */
export type UpdateStep =
  | { step: 'checking' }
  | { step: 'available'; update: Update }
  /** How much is downloaded, from 0 to 1, or `null` before the size is known */
  | { step: 'downloading'; progress: number | null }
  | { step: 'ready' }
  | { step: 'up-to-date'; version: string }
  | { step: 'failed'; message: string }

/** The version the user chose to skip is kept here, between launches */
const SKIPPED_KEY = 'skipped-update'

interface UpdateState {
  step: UpdateStep
  /** The notes of each release since the installed one, newest first */
  notes: string[] | 'loading' | 'failed'
  /** A version the user doesn't want offered, unless they ask */
  skipped: string | null
}

interface UpdateActions {
  /** Looks for an update. Unless the user `asked`, it says nothing if there isn't one. */
  check: (asked: boolean) => Promise<void>
  /** Downloads and installs the update that's been offered. */
  install: () => Promise<void>
  /** Restarts into the update, once everything quitting would wait for has finished. */
  restart: () => Promise<void>
  /** Stops offering this version, unless the user asks. */
  skip: () => void
}

/** Checking for a new version, and installing it, in the update dialog. */
export const useUpdateStore = create<UpdateState & UpdateActions>(
  (set, get) => {
    // Shown again even if it's open, in case another dialog has taken its place
    const show = (step: UpdateStep) => {
      set({ step })
      useUiStore.getState().showDialog('update')
    }
    const fail = (summary: string, error: unknown) => {
      logCaught(summary, error)
      show({
        step: 'failed',
        message: `${summary}. ${toAppError(error).message}`,
      })
    }

    return {
      step: { step: 'checking' },
      notes: 'loading',
      skipped: localStorage.getItem(SKIPPED_KEY),

      async check(asked) {
        if (asked) show({ step: 'checking' })
        let update: Update | null
        try {
          update = await check()
        } catch (error) {
          if (asked) fail("Couldn't check for updates", error)
          else logCaught("Couldn't check for updates", error)
          return
        }
        if (!update) {
          if (asked) show({ step: 'up-to-date', version: await getVersion() })
          return
        }
        if (!asked && update.version === get().skipped) {
          void info(`Not offering ${update.version}, which was skipped`)
          return
        }

        set({ notes: 'loading' })
        show({ step: 'available', update })
        try {
          set({
            notes: await fetchReleaseNotes(
              update.currentVersion,
              update.version
            ),
          })
        } catch (error) {
          logCaught("Couldn't read the release notes", error)
          set({ notes: 'failed' })
        }
      },

      async install() {
        const { step } = get()
        if (step.step !== 'available') return
        set({ step: { step: 'downloading', progress: null } })
        let size = 0
        let downloaded = 0
        try {
          await step.update.downloadAndInstall(event => {
            if (event.event === 'Started') size = event.data.contentLength ?? 0
            if (event.event !== 'Progress') return
            downloaded += event.data.chunkLength
            set({
              step: {
                step: 'downloading',
                progress: size ? downloaded / size : null,
              },
            })
          })
        } catch (error) {
          fail("Couldn't install the update", error)
          return
        }
        show({ step: 'ready' })
      },

      async restart() {
        try {
          await finishBeforeQuitting()
          await relaunch()
        } catch (error) {
          fail("Couldn't restart", error)
        }
      },

      skip() {
        const { step } = get()
        if (step.step !== 'available') return
        localStorage.setItem(SKIPPED_KEY, step.update.version)
        set({ skipped: step.update.version })
        useUiStore.getState().showDialog(null)
      },
    }
  }
)

/**
 * Looks for an update a few seconds after the app starts, so it doesn't slow starting.
 * A dev build doesn't, though Check for Updates… works in one.
 */
export function checkForUpdatesSoon() {
  if (import.meta.env.DEV) return
  setTimeout(() => void useUpdateStore.getState().check(false), 5000)
}
