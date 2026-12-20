// Commands that would work in any app. This app's own are in `app.ts`.
import path from 'node:path'

import { spawnSync } from 'node:child_process'

import type { Target } from '../../../src/lib/agent-bridge/page'
import {
  CliError,
  type Command,
  type Flags,
  type Group,
  option,
} from '../../lib/cli'
import { devApp } from '../../lib/dev-app'
import {
  actOn,
  call,
  callPage,
  evaluate,
  navigate,
  runCommand,
  waitForApp,
  windowInfo,
} from '../bridge'
import { diffShots } from '../diff'
import {
  errorsDuring,
  formatEntry,
  parseDuration,
  parseLevel,
  parseSource,
  readCrashes,
  readLogs,
} from '../logs'
import { type ShotOptions, takeShots } from '../shots'

const TARGET_HELP = '@<number from tree>, a CSS selector, or --text=<label>'
const TEXT_OPTION = { text: 'find it by its label' }

/** For a group whose commands can act on any window. */
const anyWindow: Pick<Group, 'options' | 'setUp'> = {
  options: {
    window: 'act on this window, not the main one. `status` lists them',
  },
  setUp: flags => actOn(option(flags, 'window') ?? 'main'),
}

/** For a command that changes something: also prints any error logged meanwhile. */
export function changes(command: Command): Command {
  return {
    ...command,
    async run(params, flags) {
      const errors = await errorsDuring(async () => command.run(params, flags))
      if (!errors.length) return
      console.log('\nLogged meanwhile:')
      for (const entry of errors) console.log(formatEntry(entry))
    },
  }
}

function parseSize(value: string | undefined): [number, number] {
  const match = /^(\d+)x(\d+)$/.exec(value ?? '')
  if (!match) throw new CliError('A size is like 1200x800')
  return [Number(match[1]), Number(match[2])]
}

const SHOT_OPTIONS = {
  theme: 'only light, or only dark',
  size: 'resize to <width>x<height> for it',
  out: 'the folder, if not docs/tasks-todo/temporary',
}

function parseShotOptions(flags: Flags): ShotOptions {
  const theme = option(flags, 'theme')
  const size = option(flags, 'size')
  return {
    themes: theme ? [theme] : ['light', 'dark'],
    size: size ? parseSize(size) : undefined,
    out: option(flags, 'out') ?? devApp.temporary,
  }
}

/** The element a command was given, and the params after it. */
function parseTarget(params: string[], flags: Flags): [Target, string[]] {
  const text = option(flags, 'text')
  if (text) return [{ text }, params]
  const [first, ...rest] = params
  if (!first) throw new CliError(`Which element? ${TARGET_HELP}`)
  const ref = /^@(\d+)$/.exec(first)
  return [ref ? { ref: Number(ref[1]) } : { selector: first }, rest]
}

const print = (value: unknown) =>
  console.log(
    typeof value === 'string' ? value : JSON.stringify(value, null, 2)
  )

export const general: Group[] = [
  {
    title: 'Looking',
    ...anyWindow,
    commands: [
      {
        usage: 'status',
        help: 'The app, its windows, and the checkout it runs from',
        async run() {
          const app = await call('GET /app')
          const branch = spawnSync('git', ['branch', '--show-current'], {
            cwd: devApp.desktop,
            encoding: 'utf8',
          }).stdout.trim()
          print(`${app.name} ${app.version} (pid ${app.pid})`)
          print(`${devApp.desktop}, on ${branch || 'no branch'}`)
          for (const window of await call('GET /windows')) {
            const { label, width, height, scale, theme } = window
            const notes = [
              window.focused && 'focused',
              !window.visible && 'hidden',
            ].filter(Boolean)
            print(
              `${label}: ${[`${width}x${height} @${scale}x`, theme, ...notes].join(', ')}`
            )
          }
        },
      },
      {
        usage: 'state',
        help: "The page, theme, focus and dialogs, and the app's own state",
        run: async () => print(await callPage('state')),
      },
      {
        usage: 'tree',
        help: "An outline of what's showing, with a number for each control.\nCheaper to read than a shot",
        run: async () => print(await callPage('tree')),
      },
      {
        usage: 'shot [name]',
        help: 'Pictures of the window in light and dark',
        options: SHOT_OPTIONS,
        run: ([name = 'app'], flags) =>
          takeShots(name, parseShotOptions(flags)),
      },
      {
        usage: 'styleguide [section…]',
        help: 'Pictures of every section of the styleguide, or of some, then back\nto the app',
        options: SHOT_OPTIONS,
        switches: { list: 'only list the sections' },
        async run(wanted, flags) {
          await navigate({ url: '/styleguide.html' })
          try {
            const sections = (await evaluate(
              "return [...document.querySelectorAll('[data-section]')].map(a => a.dataset.section)"
            )) as string[]
            if (flags.list) {
              print(sections.join('\n'))
              return
            }
            const missing = wanted.filter(id => !sections.includes(id))
            if (missing.length) {
              throw new CliError(
                `There's no ${missing.join(' or ')}. There is: ${sections.join(', ')}`
              )
            }
            for (const id of wanted.length ? wanted : sections) {
              await navigate({ url: `/styleguide.html?section=${id}` })
              await takeShots(`styleguide-${id}`, parseShotOptions(flags))
            }
          } finally {
            await navigate({ url: '/' })
          }
        },
      },
    ],
  },
  {
    title: 'Doing',
    ...anyWindow,
    commands: [
      changes({
        usage: 'click <target>',
        help: `Click ${TARGET_HELP}`,
        options: TEXT_OPTION,
        async run(params, flags) {
          const [target] = parseTarget(params, flags)
          print(`Clicked ${await callPage('click', target)}`)
        },
      }),

      changes({
        usage: 'fill <target> <value>',
        help: "Replace what's in a field. Targets are as for click",
        options: TEXT_OPTION,
        async run(params, flags) {
          const [target, value] = parseTarget(params, flags)
          print(`Filled ${await callPage('fill', target, value.join(' '))}`)
        },
      }),

      changes({
        usage: 'type <text>',
        help: 'Type into whatever has focus',
        run: async params =>
          print(`Typed into ${await callPage('type', params.join(' '))}`),
      }),

      changes({
        usage: 'key <combo>',
        help: 'Press keys, such as mod+k or escape',
        async run([combo]) {
          if (!combo) throw new CliError('Which keys? For example, mod+k')
          const { target, handled } = await callPage('key', combo)
          print(`${combo} went to ${target}, ${handled ? '' : 'not '}handled`)
        },
      }),
      changes({
        usage: 'run-command <id>',
        help: "Run one of the app's commands, as the palette would",
        switches: { list: 'list them all instead' },
        async run([id], flags) {
          if (flags.list) return print(await callPage('listCommands'))
          if (!id) throw new CliError('Which command? --list has them all')
          print(`Ran "${await runCommand(id)}"`)
        },
      }),

      {
        usage: 'resize <w>x<h>',
        help: 'Resize the window, in points',
        async run([size]) {
          await call('POST /window', { size: parseSize(size) })
          const { width, height } = await windowInfo()
          print(`It's ${width}x${height}`)
        },
      },

      changes({
        usage: 'goto <path>',
        help: 'Load another page from the dev server. / goes back',
        async run([url]) {
          if (!url?.startsWith('/')) {
            throw new CliError('A path starts with /, such as /index.html')
          }
          await navigate({ url })
          print(`At ${url}`)
        },
      }),

      {
        usage: 'theme <name>',
        help: 'Change the theme setting to light or dark, or system to follow\nthe Mac',
        async run([theme]) {
          if (theme !== 'light' && theme !== 'dark' && theme !== 'system') {
            throw new CliError('A theme is light, dark or system')
          }
          await callPage('setTheme', theme)
          if (theme !== 'system') await callPage('waitForTheme', theme)
          print(`The theme is ${theme}`)
        },
      },
      changes({
        usage: 'reload',
        help: 'Reload the page',
        async run() {
          await navigate({ reload: true })
          print('Reloaded')
        },
      }),
      {
        usage: 'wait [text]',
        help: 'Wait until the outline has this text in it, or with none, until\nthe app is running',
        options: { timeout: 'how long, if not 30s' },
        switches: {
          gone: 'until the text has gone',
          restart: 'until the app has restarted, after a change to the Rust',
        },
        async run(params, flags) {
          const timeout = parseDuration(option(flags, 'timeout') ?? '30s')
          const text = params.join(' ')
          if (text) {
            await callPage('waitForText', text, Boolean(flags.gone), timeout)
            print(`"${text}" ${flags.gone ? 'has gone' : 'is there'}`)
          } else {
            await waitForApp(Boolean(flags.restart), timeout)
            print('The app is ready')
          }
        },
      },

      changes({
        usage: 'eval <js>',
        help: 'Run JavaScript in the page. An expression, or if it has a return\nin it, the body of an async function',
        async run(params) {
          const js = params.join(' ')
          if (!js) throw new CliError('What JavaScript?')
          print(await evaluate(/\breturn\b/.test(js) ? js : `return (${js}\n)`))
        },
      }),
    ],
  },
  {
    title: "Checking, which doesn't need the app to be running",
    commands: [
      {
        usage: 'logs',
        help: 'Recent warnings and errors, from Rust, the front end and the dev\nterminal',
        options: {
          level: 'the lowest level to show, if not warn',
          since: 'how far back, if not 30m',
          source: 'only rust, js or dev',
          grep: 'only what matches this regular expression',
          limit: 'how many, if not 50',
        },
        switches: {
          full: "don't cut long messages short",
          crashes: "macOS's reports of the app crashing, instead",
        },
        async run(_, flags) {
          if (flags.crashes) {
            print(await readCrashes())
            return
          }
          const source = option(flags, 'source')
          const grep = option(flags, 'grep')
          print(
            await readLogs({
              level: parseLevel(option(flags, 'level') ?? 'warn'),
              sinceMs: parseDuration(option(flags, 'since') ?? '30m'),
              limit: Number(option(flags, 'limit') ?? 50),
              full: Boolean(flags.full),
              ...(source && { source: parseSource(source) }),
              ...(grep && { grep: new RegExp(grep, 'i') }),
            })
          )
        },
      },
      {
        usage: 'diff <a> <b>',
        help: 'What changed between two shots, or between two folders of them\nwith the same names',
        options: { out: 'where to put pictures of what changed' },
        async run([a, b], flags) {
          if (!a || !b) throw new CliError('Which two shots, or folders?')
          const out =
            option(flags, 'out') ?? path.join(devApp.temporary, 'diff')
          print(await diffShots(path.resolve(a), path.resolve(b), out))
        },
      },
    ],
  },
]
