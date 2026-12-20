import { debug, error, info, warn } from '@tauri-apps/plugin-log'

/** Marks lines that came from the console, in the log. */
const MARKER = '[console]'

const LOG = { debug, log: info, info, warn, error }

/**
 * Copies everything printed to the console into the log as well, so `bun run app logs`
 * has what libraries print, and any `console.log` left in while debugging.
 */
export function copyConsoleToLog() {
  for (const method of Object.keys(LOG) as (keyof typeof LOG)[]) {
    const print = console[method].bind(console)
    console[method] = (...args: unknown[]) => {
      print(...args)
      // If logging fails there's nowhere left to say so
      LOG[method](`${MARKER} ${formatArgs(args)}`).catch(() => {})
    }
  }
}

/** Joins the arguments roughly as the console shows them. */
export function formatArgs(args: unknown[]): string {
  return args
    .map(arg => {
      if (typeof arg === 'string') return arg
      // WebKit's stack doesn't include the message
      if (arg instanceof Error) return `${String(arg)}\n${arg.stack ?? ''}`
      try {
        return JSON.stringify(arg) ?? String(arg)
      } catch {
        return String(arg)
      }
    })
    .join(' ')
}
