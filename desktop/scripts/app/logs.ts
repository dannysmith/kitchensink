// Reads the dev app's logs, from three sources:
//
//   rust  what Rust logs
//   js    what the front end logs, and what it prints to the console ([console])
//   dev   what `bun run tauri:dev` prints, which is Vite and Cargo
import { readdir, readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'

import { CliError } from '../lib/cli'
import { devApp } from '../lib/dev-app'

const LEVELS = ['trace', 'debug', 'info', 'warn', 'error'] as const
type Level = (typeof LEVELS)[number]
const SOURCES = ['rust', 'js', 'dev'] as const
type Source = (typeof SOURCES)[number]

interface Entry {
  /** The dev terminal's lines have none */
  time: Date | null
  level: Level
  source: Source
  target: string
  message: string
  count: number
}

export interface LogOptions {
  source?: Source
  level: Level
  sinceMs: number
  grep?: RegExp
  limit: number
  full: boolean
}

const APP_LOG = path.join(devApp.logs, `${devApp.productName}.log`)
const DEV_LOG = path.join(devApp.logs, 'tauri-dev.log')

// tauri-plugin-log's own format. Its times are in UTC
const APP_LINE =
  /^\[(\d{4}-\d{2}-\d{2})\]\[(\d{2}:\d{2}:\d{2})\]\[([^\]]*)\]\[(TRACE|DEBUG|INFO|WARN|ERROR)\] ?(.*)$/
// Terminal codes for colours and links, which start with the escape character
// oxlint-disable-next-line no-control-regex
const CODES = /\x1b(?:\[[0-9;?]*[A-Za-z]|\]8;;.*?\x1b\\)/g
// Indented lines, and Cargo's numbered ones (`10 |`), belong to the line before
const CONTINUES = /^\s|^\d+\s*\|/
// Except what Cargo and Tauri say they're doing, which is lined up on the right
const STATUS = /^\s+([A-Z][a-z]+) /
// Whole words, not part of a name such as `quick-error` or `error.rs`
const ERROR = /(^|\s)error(\[|:|\s|$)|panicked/i
// Vite starts its warnings with (!)
const WARNING = /(^|\s)warning(\[|:|\s|$)|^\(!\)/i
const isExcerpt = (line: string) => CONTINUES.test(line) && !STATUS.test(line)

const MAX_MESSAGE = 400
const MAX_EXTRA_LINES = 4

const readIfThere = (file: string) => readFile(file, 'utf8').catch(() => '')

export function parseAppLog(text: string): Entry[] {
  const entries: Entry[] = []
  for (const line of text.split('\n')) {
    const match = APP_LINE.exec(line)
    if (match) {
      const [, date, time, target = '', level = '', message = ''] = match
      const js = target.startsWith('webview')
      entries.push({
        time: new Date(`${date}T${time}Z`),
        level: level.toLowerCase() as Level,
        source: js ? 'js' : 'rust',
        target: js ? 'js' : target.replace(/^kitchensink_desktop_lib::/, ''),
        message,
        count: 1,
      })
    } else if (line) {
      // More of the message before, such as its stack
      const last = entries.at(-1)
      if (last) last.message += `\n${line}`
    }
  }
  return entries
}

/** The app prints its log to the terminal as well, so `appLog` is what to leave out. */
export function parseDevLog(text: string, appLog = ''): Entry[] {
  const entries: Entry[] = []
  const fromApp = new Set(appLog.split('\n'))
  for (const raw of text.replace(CODES, '').split('\n')) {
    // Cargo redraws its progress bar over itself
    const line = raw.slice(raw.lastIndexOf('\r') + 1).trimEnd()
    if (!line.trim() || line.trimStart().startsWith('Building [')) continue
    if (APP_LINE.test(line) || fromApp.has(line)) continue
    const last = entries.at(-1)
    if (last && isExcerpt(line)) {
      last.message += `\n${line}`
      continue
    }
    entries.push({
      time: null,
      level: ERROR.test(line) ? 'error' : WARNING.test(line) ? 'warn' : 'info',
      source: 'dev',
      target: 'dev',
      message: line.trimStart(),
      count: 1,
    })
  }
  return entries
}

/** Turns repeats of the same line into one, with a count. */
export function collapse(entries: Entry[]): Entry[] {
  const collapsed: Entry[] = []
  for (const entry of entries) {
    const last = collapsed.at(-1)
    if (
      last?.source === entry.source &&
      last.level === entry.level &&
      last.message === entry.message
    ) {
      last.count += 1
      last.time = entry.time
    } else {
      collapsed.push({ ...entry })
    }
  }
  return collapsed
}

export function formatEntry(entry: Entry, full = false): string {
  const time = entry.time?.toISOString().slice(11, 19) ?? '--:--:--'
  const [first = '', ...rest] = entry.message.split('\n')
  // The interesting part of a stack is the part that's ours
  const ours = rest.filter(line => !line.includes('/node_modules/'))
  const extra = full ? rest : ours.slice(0, MAX_EXTRA_LINES)
  let message = [first, ...extra.map(line => `    ${line}`)].join('\n')
  if (!full) {
    if (message.length > MAX_MESSAGE) {
      message = `${message.slice(0, MAX_MESSAGE)}…`
    }
    const hidden = rest.length - extra.length
    if (hidden) message += `\n    … ${hidden} more lines (--full)`
  }
  const count = entry.count > 1 ? ` (×${entry.count})` : ''
  return `${time} ${entry.level.toUpperCase().padEnd(5)} ${entry.target}  ${message}${count}`
}

/**
 * Everything in the app's log, oldest first: the files that filled up, whose names end
 * in their dates, then the one in use.
 */
async function readAppLog() {
  const full = (await readdir(devApp.logs).catch(() => []))
    .filter(
      name => name.startsWith(`${devApp.productName}_`) && name.endsWith('.log')
    )
    .sort()
    .map(name => path.join(devApp.logs, name))
  return (await Promise.all([...full, APP_LOG].map(readIfThere))).join('\n')
}

/** What the dev terminal has printed since the app was last rebuilt. */
async function readDevLog() {
  const log = await readIfThere(DEV_LOG)
  return log.slice(Math.max(0, log.lastIndexOf('Rebuilding application')))
}

/** What matches, oldest first. */
export async function readLogs(options: LogOptions): Promise<string> {
  const since = Date.now() - options.sinceMs
  const matches = (entry: Entry) =>
    (!options.source || entry.source === options.source) &&
    LEVELS.indexOf(entry.level) >= LEVELS.indexOf(options.level) &&
    (!entry.time || entry.time.getTime() >= since) &&
    (!options.grep || options.grep.test(`${entry.target} ${entry.message}`))
  const show = (entries: Entry[]) =>
    collapse(entries.filter(matches))
      .slice(-options.limit)
      .map(entry => formatEntry(entry, options.full))
      .join('\n')

  const appLog = await readAppLog()
  const app = show(parseAppLog(appLog))
  const dev = show(parseDevLog(await readDevLog(), appLog))
  return (
    [app, dev && `From the dev terminal, since the last rebuild:\n${dev}`]
      .filter(Boolean)
      .join('\n\n') || 'Nothing in the logs matches'
  )
}

/** Runs something, and gives back any errors the app logged meanwhile. */
export async function errorsDuring(run: () => Promise<void>) {
  const sizeOf = () =>
    stat(APP_LOG).then(
      file => file.size,
      () => 0
    )
  const before = await sizeOf()
  await run()
  // The front end's reach the file a moment after they happen
  await Bun.sleep(150)

  const log = await readFile(APP_LOG).catch(() => Buffer.alloc(0))
  // If it's smaller, it filled up and a new one was started
  const added = log.subarray(log.length < before ? 0 : before).toString()
  return parseAppLog(added).filter(entry => entry.level === 'error')
}

/** Reads `30s`, `5m`, `2h` or `1d` as milliseconds. */
export function parseDuration(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value)
  if (!match) {
    throw new CliError(`"${value}" isn't a time like 30s, 5m, 2h or 1d`)
  }
  const unit = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }
  return Number(match[1]) * unit[match[2] as keyof typeof unit]
}

export const parseLevel = (value: string) => oneOf('level', LEVELS, value)
export const parseSource = (value: string) => oneOf('source', SOURCES, value)

function oneOf<T extends string>(
  flag: string,
  allowed: readonly T[],
  value: string
): T {
  if (allowed.includes(value as T)) return value as T
  throw new CliError(`--${flag} is one of ${allowed.join(', ')}`)
}

const CRASHES = path.join(homedir(), 'Library/Logs/DiagnosticReports')

/** macOS's reports of the app crashing, and what the newest says. */
export async function readCrashes(): Promise<string> {
  const names = (await readdir(CRASHES).catch(() => [])).filter(
    name =>
      /^(kitchensink-desktop|Kitchen Sink)/.test(name) && name.endsWith('.ips')
  )
  const reports = await Promise.all(
    names.map(async name => {
      const file = path.join(CRASHES, name)
      return { file, time: (await stat(file)).mtime }
    })
  )
  const [newest, ...older] = reports.sort((a, b) => +b.time - +a.time)
  if (!newest) return 'macOS has no reports of the app crashing'
  return [
    ...older.slice(0, 4).map(({ file }) => file),
    `\nThe newest, ${newest.file}:`,
    summariseCrash(await readFile(newest.file, 'utf8')),
  ].join('\n')
}

interface CrashReport {
  exception?: { type?: string; signal?: string; subtype?: string }
  termination?: { indicator?: string; reasons?: string[] }
  faultingThread?: number
  threads?: {
    frames?: { imageIndex?: number; symbol?: string; imageOffset?: number }[]
  }[]
  usedImages?: { name?: string }[]
}

/** A macOS crash report is a line of JSON, then the rest as more JSON. */
export function summariseCrash(text: string): string {
  let report: CrashReport
  try {
    report = JSON.parse(text.slice(text.indexOf('\n') + 1)) as CrashReport
  } catch {
    return text.slice(0, 2000)
  }
  const { exception = {}, termination = {}, faultingThread = 0 } = report
  const frames = report.threads?.[faultingThread]?.frames ?? []
  return [
    `exception: ${[exception.type, exception.signal, exception.subtype].filter(Boolean).join(' ')}`,
    `termination: ${termination.indicator ?? 'unknown'}`,
    ...(termination.reasons ?? []).map(reason => `  ${reason}`),
    `thread ${faultingThread}, which crashed:`,
    ...frames.slice(0, 20).map(frame => {
      const image = report.usedImages?.[frame.imageIndex ?? -1]?.name ?? '?'
      return `  ${frame.symbol ?? `+${frame.imageOffset ?? '?'}`}  (${image})`
    }),
  ].join('\n')
}
