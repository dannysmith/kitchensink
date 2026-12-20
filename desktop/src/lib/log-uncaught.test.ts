import { error as logError } from '@tauri-apps/plugin-log'
import { beforeAll, expect, it, vi } from 'vitest'

import { logUncaughtErrors } from './log-uncaught'

beforeAll(logUncaughtErrors)

it('logs an error nothing caught', () => {
  window.dispatchEvent(
    new ErrorEvent('error', { error: new Error('Thrown in a click') })
  )
  expect(logError).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining('Uncaught error: Error: Thrown in a click\n')
  )
})

it('logs a failed command nobody handled', () => {
  const event = Object.assign(new Event('unhandledrejection'), {
    reason: { kind: 'couldNotOpen', message: 'No such folder' },
  })
  window.dispatchEvent(event)
  expect(logError).toHaveBeenCalledExactlyOnceWith(
    'Unhandled rejection: No such folder (couldNotOpen)'
  )
})

it('gives up quietly when logging fails', async () => {
  vi.mocked(logError).mockRejectedValueOnce('no Tauri here')
  window.dispatchEvent(new ErrorEvent('error', { message: 'Broken' }))
  // A rejection nobody handled would fail the run
  await Promise.resolve()
  expect(logError).toHaveBeenCalledOnce()
})
