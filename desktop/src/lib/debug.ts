import type { HotkeyPlatform } from '@tanstack/react-hotkeys'

import { beforeQuit } from './before-quit'
import { commands } from './bindings'
import type { CommandDefinitions } from './commands'
import { LOOK_LIKE_KEY, PLATFORM } from './platform'

const send = (event: string) => () => {
  window.dispatchEvent(new Event(event))
}

/** Gives the window another platform's frame, and reloads it to look like that platform. */
const lookLike = (platform: HotkeyPlatform, label: string) =>
  ({
    label: `Look Like ${label}`,
    group: 'Developer',
    checked: PLATFORM === platform,
    run: async () => {
      localStorage.setItem(LOOK_LIKE_KEY, platform)
      await commands.debugLookLike(platform)
      location.reload()
    },
  }) as const

/**
 * Dev only. Shows the other platforms' title bars, and breaks the app on purpose, to see
 * what it does about it. Each of those should end up in the log.
 */
export const debugCommands = {
  'debug-look-like-mac': lookLike('mac', 'macOS'),
  'debug-look-like-windows': lookLike('windows', 'Windows'),
  'debug-look-like-linux': lookLike('linux', 'Linux'),
  'debug-fill-sink': {
    label: 'Fill the Sink',
    group: 'Developer',
    run: async () => {
      await commands.debugSeedDishes()
    },
  },
  'debug-crash-panel': {
    label: 'Crash the Main Area',
    group: 'Developer',
    run: send('debug:crash-main'),
  },
  'debug-crash-window': {
    label: 'Crash the Window',
    group: 'Developer',
    run: send('debug:crash-window'),
  },
  'debug-throw': {
    label: 'Throw an Error',
    group: 'Developer',
    // Later, so that nothing is there to catch it
    run: () => {
      setTimeout(() => {
        throw new Error('Thrown on purpose')
      })
    },
  },
  'debug-reject': {
    label: 'Reject a Promise',
    group: 'Developer',
    run: () => {
      void Promise.reject(new Error('Rejected on purpose'))
    },
  },
  'debug-fail': {
    label: 'Fail in Rust',
    group: 'Developer',
    run: async () => {
      await commands.debugFail()
    },
  },
  'debug-toast': {
    label: 'Toast from Rust',
    group: 'Developer',
    run: async () => {
      await commands.debugToast()
    },
  },
  'debug-refuse-quit': {
    label: 'Refuse to Quit',
    group: 'Developer',
    run: () => {
      beforeQuit(() => Promise.reject(new Error('It was told to refuse')))
    },
  },
  'debug-panic': {
    label: 'Panic in Rust',
    group: 'Developer',
    run: async () => {
      await commands.debugPanic()
    },
  },
} satisfies CommandDefinitions
