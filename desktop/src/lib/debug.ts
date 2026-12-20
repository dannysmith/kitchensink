import { commands } from './bindings'
import { toastError } from './toast'

/** Ways to break the app on purpose, each of which should end up in the log. */
export const BREAKAGES = {
  panel: {
    label: 'Crash this panel',
    run: () => window.dispatchEvent(new Event('debug:crash-main')),
  },
  window: {
    label: 'Crash the window',
    run: () => window.dispatchEvent(new Event('debug:crash-window')),
  },
  click: {
    label: 'Throw in a click',
    run: () => {
      throw new Error('Thrown on purpose, in a click')
    },
  },
  promise: {
    label: 'Reject a promise',
    run: () => void Promise.reject(new Error('Rejected on purpose')),
  },
  rust: {
    label: 'Fail in Rust',
    run: () =>
      void commands
        .debugFail()
        .catch(error => toastError("Couldn't do it", error)),
  },
  toast: { label: 'Toast from Rust', run: () => void commands.debugToast() },
  panic: { label: 'Panic in Rust', run: () => void commands.debugPanic() },
}

export type Breakage = keyof typeof BREAKAGES
