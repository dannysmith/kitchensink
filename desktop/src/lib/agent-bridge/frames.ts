/**
 * WebKit stops animation frames while a window is hidden behind others, as the dev
 * app's usually is. This is what the rest of the bridge uses to get round that.
 */

export const sleep = (ms: number) =>
  new Promise(resolve => setTimeout(resolve, ms))

/** The next animation frame, or a moment later if there isn't one. */
export const nextFrame = () =>
  Promise.race([
    new Promise(resolve => requestAnimationFrame(resolve)),
    sleep(50),
  ])

let activeCalls = 0
let restoreFrames = () => {}

/**
 * Runs a bridge call with animation frames that can't stall. Base UI waits for one
 * before it opens a popup from a click, moves focus into it, or removes it after it
 * closes. During the call, each frame that's asked for also fires from a timeout, if
 * the real one doesn't come first. Calls that overlap share one set of fallbacks,
 * which the last to finish removes.
 */
export async function withFrames<T>(call: () => Promise<T>): Promise<T> {
  if (activeCalls++ === 0) restoreFrames = installFallbacks()
  try {
    return await call()
  } finally {
    if (--activeCalls === 0) restoreFrames()
  }
}

/** Replaces the frame functions, and returns a function that puts them back. */
function installFallbacks() {
  const request = window.requestAnimationFrame
  const cancel = window.cancelAnimationFrame
  const fallbacks = new Map<number, ReturnType<typeof setTimeout>>()

  window.requestAnimationFrame = callback => {
    let ran = false
    const run = (time: number) => {
      if (ran) return
      ran = true
      clearTimeout(fallbacks.get(id))
      fallbacks.delete(id)
      callback(time)
    }
    const id = request.call(window, run)
    fallbacks.set(
      id,
      setTimeout(() => run(performance.now()), 20)
    )
    return id
  }
  window.cancelAnimationFrame = id => {
    cancel.call(window, id)
    clearTimeout(fallbacks.get(id))
    fallbacks.delete(id)
  }

  return () => {
    window.requestAnimationFrame = request
    window.cancelAnimationFrame = cancel
    // Anything still pending waits for a real frame, so cancelling it still works
    for (const timeout of fallbacks.values()) clearTimeout(timeout)
  }
}
