import { info, warn } from '@tauri-apps/plugin-log'
import { afterEach, expect, it, vi } from 'vitest'

import { copyConsoleToLog, formatArgs } from './console'

const originals = { ...console }
afterEach(() => {
  Object.assign(console, originals)
})

it('copies to the matching level of the log, and still prints', () => {
  const printed = vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'log').mockImplementation(() => {})
  copyConsoleToLog()

  // oxlint-disable no-console -- it's what's being tested
  console.warn('careful', 1)
  console.log('hello')

  expect(printed).toHaveBeenCalledWith('careful', 1)
  expect(warn).toHaveBeenCalledExactlyOnceWith('[console] careful 1')
  expect(info).toHaveBeenCalledExactlyOnceWith('[console] hello')
})

it('reads anything that can be printed', () => {
  const error = Object.assign(new Error('boom'), { stack: 'at somewhere' })
  const circular: Record<string, unknown> = {}
  circular.self = circular
  expect(formatArgs(['a', 3, { b: 1 }, error, undefined, circular])).toBe(
    'a 3 {"b":1} Error: boom\nat somewhere undefined [object Object]'
  )
})
