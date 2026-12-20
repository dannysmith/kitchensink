import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { withFrames } from './frames'

const real = window.requestAnimationFrame
// A hidden window's: it takes the request, and never runs it
const stalled = vi.fn(() => 1)

beforeEach(() => {
  window.requestAnimationFrame = stalled
})
afterEach(() => {
  window.requestAnimationFrame = real
})

const aFrame = () =>
  new Promise<boolean>(resolve => {
    requestAnimationFrame(() => resolve(true))
  })

it('runs frames asked for during the call, then puts everything back', async () => {
  expect(await withFrames(aFrame)).toBe(true)
  expect(stalled).toHaveBeenCalledOnce()
  expect(window.requestAnimationFrame).toBe(stalled)
})

it('keeps frames running until the last of several calls has finished', async () => {
  let finishFirst = () => {}
  const first = withFrames(
    () => new Promise<void>(resolve => (finishFirst = resolve))
  )
  const ran = await withFrames(async () => {
    finishFirst()
    await first
    return aFrame()
  })
  expect(ran).toBe(true)
  expect(window.requestAnimationFrame).toBe(stalled)
})
