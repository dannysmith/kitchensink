import { describe, expect, it } from 'vitest'

import {
  collapse,
  formatEntry,
  parseAppLog,
  parseDevLog,
  parseDuration,
  parseLevel,
  summariseCrash,
} from './logs'

const lines = (...text: string[]) => text.join('\n')

describe('parseAppLog', () => {
  it("tells Rust's lines from the front end's", () => {
    const entries = parseAppLog(
      lines(
        '[2026-12-20][02:13:54][kitchensink_desktop_lib::commands::app][WARN] Careful',
        '[2026-12-20][02:13:55][webview::load@http://localhost/a.ts:5:2][INFO] [console] hello'
      )
    )
    expect(entries).toEqual([
      {
        time: new Date('2026-12-20T02:13:54Z'),
        level: 'warn',
        source: 'rust',
        target: 'commands::app',
        message: 'Careful',
        count: 1,
      },
      {
        time: new Date('2026-12-20T02:13:55Z'),
        level: 'info',
        source: 'js',
        target: 'js',
        message: '[console] hello',
        count: 1,
      },
    ])
  })

  it('keeps a stack with its error', () => {
    const text = lines('TypeError: boom', '  at main.tsx:3', 'load@a.ts:1')
    const [entry] = parseAppLog(
      `[2026-12-20][02:13:54][webview][ERROR] ${text}`
    )
    expect(entry?.message).toBe(text)
  })
})

describe('parseDevLog', () => {
  it('drops colours, progress bars and what the app itself logged', () => {
    const fromApp = lines(
      '[2026-12-20][02:00:00][webview][ERROR] boom',
      'Sidebar@http://localhost/src/Sidebar.tsx:3:4'
    )
    const entries = parseDevLog(
      lines(
        '\x1b[32mVITE v8.4.4  ready\x1b[0m',
        '    Building [====>  ] 3/9: tauri\r    Building [=====> ] 4/9: tauri',
        fromApp,
        '\x1b[1;33mwarning\x1b[0m: unused variable',
        '   Compiling quick-error v2.0.1',
        '(!) Your Vite config uses something old',
        '    Finished \x1b]8;;https://doc.rust-lang.org\x1b\\`dev` profile\x1b]8;;\x1b\\',
        "thread 'main' panicked at src/lib.rs:3:1"
      ),
      fromApp
    )
    expect(entries.map(entry => [entry.level, entry.message])).toEqual([
      ['info', 'VITE v8.4.4  ready'],
      ['warn', 'warning: unused variable'],
      ['info', 'Compiling quick-error v2.0.1'],
      ['warn', '(!) Your Vite config uses something old'],
      ['info', 'Finished `dev` profile'],
      ['error', "thread 'main' panicked at src/lib.rs:3:1"],
    ])
  })

  it("keeps Cargo's excerpt of the source with the error", () => {
    const text = lines(
      'error[E0425]: cannot find value `y`',
      '  --> src/lib.rs:10:5',
      '   |',
      '10 |     y',
      '   |     ^ not found'
    )
    expect(parseDevLog(text)).toMatchObject([{ level: 'error', message: text }])
  })
})

it('turns repeats into one, at the latest time', () => {
  const entries = parseAppLog(
    lines(
      '[2026-12-20][02:00:00][webview][WARN] slow',
      '[2026-12-20][02:00:05][webview][WARN] slow',
      '[2026-12-20][02:00:06][webview][WARN] other',
      '[2026-12-20][02:00:07][webview][WARN] slow'
    )
  )
  expect(collapse(entries).map(entry => formatEntry(entry))).toEqual([
    '02:00:05 WARN  js  slow (×2)',
    '02:00:06 WARN  js  other',
    '02:00:07 WARN  js  slow',
  ])
})

it('cuts a long message short, unless asked for all of it', () => {
  const stack = Array.from({ length: 8 }, (_, i) => `line ${i}`)
  const [entry] = parseAppLog(
    lines('[2026-12-20][02:00:00][webview][ERROR] boom', ...stack)
  )
  expect(formatEntry(entry!).split('\n')).toEqual([
    '02:00:00 ERROR js  boom',
    '    line 0',
    '    line 1',
    '    line 2',
    '    line 3',
    '    … 4 more lines (--full)',
  ])
  expect(formatEntry(entry!, true)).toContain('line 7')
})

it("leaves libraries' own lines out of a stack", () => {
  const [entry] = parseAppLog(
    lines(
      '[2026-12-20][02:00:00][webview][ERROR] boom',
      'render@http://localhost/node_modules/react.js:1:2',
      'Sidebar@http://localhost/src/Sidebar.tsx:3:4'
    )
  )
  expect(formatEntry(entry!).split('\n')).toEqual([
    '02:00:00 ERROR js  boom',
    '    Sidebar@http://localhost/src/Sidebar.tsx:3:4',
    '    … 1 more lines (--full)',
  ])
})

it.each([
  ['30s', 30_000],
  ['5m', 300_000],
  ['2h', 7_200_000],
  ['1d', 86_400_000],
])('reads %s as a length of time', (text, ms) => {
  expect(parseDuration(text)).toBe(ms)
})

it('rejects a time or a level it has no meaning for', () => {
  expect(() => parseDuration('5x')).toThrow('"5x" isn\'t a time')
  expect(() => parseLevel('loud')).toThrow('--level is one of trace, debug')
})

describe('summariseCrash', () => {
  it('says what crashed and where', () => {
    const report = lines(
      JSON.stringify({ app_name: 'kitchensink-desktop' }),
      JSON.stringify({
        exception: { type: 'EXC_CRASH', signal: 'SIGABRT' },
        termination: { indicator: 'Abort trap: 6' },
        faultingThread: 1,
        threads: [
          {},
          {
            frames: [
              { imageIndex: 0, symbol: '__pthread_kill' },
              { imageIndex: 1, imageOffset: 4096 },
            ],
          },
        ],
        usedImages: [{ name: 'libsystem.dylib' }, { name: 'kitchensink' }],
      })
    )
    expect(summariseCrash(report)).toBe(
      lines(
        'exception: EXC_CRASH SIGABRT',
        'termination: Abort trap: 6',
        'thread 1, which crashed:',
        '  __pthread_kill  (libsystem.dylib)',
        '  +4096  (kitchensink)'
      )
    )
  })

  it("shows the start of a report it can't read", () => {
    expect(summariseCrash('header\nnot json')).toBe('header\nnot json')
  })
})
