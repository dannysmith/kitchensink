import { describe, expect, it } from 'vitest'

import { describeError, toAppError } from './errors'

const fromRust = { kind: 'couldNotOpen', message: 'No such folder' } as const

describe('toAppError', () => {
  it.each([
    ['an error from a command', fromRust, fromRust],
    [
      'an exception',
      new TypeError('x is not a function'),
      { kind: 'unexpected', message: 'x is not a function' },
    ],
    [
      "one of Tauri's own errors, which are strings",
      'command not allowed',
      { kind: 'unexpected', message: 'command not allowed' },
    ],
    ['nothing', undefined, { kind: 'unexpected', message: 'undefined' }],
  ])('reads %s', (_, caught, expected) => {
    expect(toAppError(caught)).toEqual(expected)
  })
})

describe('describeError', () => {
  it('keeps the kind of an error from a command', () => {
    expect(describeError(fromRust)).toBe('No such folder (couldNotOpen)')
  })

  it.each([
    ["adds the message to WebKit's stack", 'load@app.js:1:2'],
    ["leaves Chromium's stack as it is", 'Error: Broken\n    at load (app.js)'],
  ])('%s', (_, stack) => {
    const error = Object.assign(new Error('Broken'), { stack })
    const description = describeError(error)
    expect(description.match(/Error: Broken/g)).toHaveLength(1)
    expect(description.endsWith(stack)).toBe(true)
  })

  it('follows an error to its cause', () => {
    const error = new Error("Couldn't open", { cause: fromRust })
    expect(describeError(error)).toContain(
      '\nCaused by: No such folder (couldNotOpen)'
    )
  })
})
