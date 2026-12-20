import { commands } from './bindings'
import type { CommandDefinitions } from './commands'

const send = (event: string) => () => {
  window.dispatchEvent(new Event(event))
}

/**
 * Dev only. Ways to break the app on purpose, to see what it does about it. Each should
 * end up in the log.
 */
export const debugCommands = {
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
  'debug-panic': {
    label: 'Panic in Rust',
    group: 'Developer',
    run: async () => {
      await commands.debugPanic()
    },
  },
} satisfies CommandDefinitions
