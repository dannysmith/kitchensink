import { toast } from 'sonner'

import { toAppError } from './errors'
import { logCaught } from './log-uncaught'

/** Shows a message in the corner. It works anywhere, not only in components. */
export { toast }

/** Tells the user that something failed and why, and puts the rest in the log. */
export function toastError(summary: string, caught: unknown) {
  logCaught(summary, caught)
  toast.error(summary, {
    description: toAppError(caught).message,
    // Long enough to read twice
    duration: 8000,
  })
}
