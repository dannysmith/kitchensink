import type { AppError } from './bindings'

/**
 * Turns anything caught into an error with a message to show. One from a command
 * already is one. Anything else is a bug, so its kind is `unexpected`.
 */
export function toAppError(caught: unknown): AppError {
  if (isAppError(caught)) return caught
  return {
    kind: 'unexpected',
    message: caught instanceof Error ? caught.message : String(caught),
  }
}

/** Everything there is to know about an error, for the log or a bug report. */
export function describeError(caught: unknown): string {
  if (isAppError(caught)) return `${caught.message} (${caught.kind})`
  if (!(caught instanceof Error)) return String(caught)

  const summary = String(caught)
  // WebKit's stack leaves out the message, and Chromium's starts with it
  const stack = caught.stack ?? ''
  const description = stack.startsWith(summary) ? stack : `${summary}\n${stack}`
  return caught.cause === undefined
    ? description
    : `${description}\nCaused by: ${describeError(caught.cause)}`
}

function isAppError(caught: unknown): caught is AppError {
  return (
    typeof caught === 'object' &&
    caught !== null &&
    !(caught instanceof Error) &&
    'kind' in caught &&
    'message' in caught
  )
}
