import { error as logError } from '@tauri-apps/plugin-log'

import { describeError } from './errors'

/** Logs every error in this window that nothing else handles. */
export function logUncaughtErrors() {
  window.addEventListener('error', event => {
    logCaught('Uncaught error', event.error ?? event.message)
  })
  window.addEventListener('unhandledrejection', event => {
    logCaught('Unhandled rejection', event.reason)
  })
}

/** Logs an error with everything known about it. */
export function logCaught(summary: string, caught: unknown, details = '') {
  // If logging fails, reporting that would fail too, and never stop
  logError(`${summary}: ${describeError(caught)}${details}`).catch(() => {})
}
