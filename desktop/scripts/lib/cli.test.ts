import { expect, it } from 'vitest'

import { checkFlags, type Command, formatHelp, parseArgs } from './cli'

const shot: Command = {
  usage: 'shot [name]',
  help: 'Pictures of the window\nin both themes',
  options: { theme: 'light or dark' },
  switches: { quiet: 'print nothing' },
  run: () => {},
}

it('tells flags from params, wherever they are', () => {
  expect(parseArgs(['shot', '--theme=dark', 'home', '--quiet'])).toEqual({
    params: ['shot', 'home'],
    flags: { theme: 'dark', quiet: true },
  })
})

it('keeps an = inside a value', () => {
  expect(parseArgs(['--text=a=b']).flags).toEqual({ text: 'a=b' })
})

it.each([
  [{ colour: 'red' }, "shot doesn't take --colour. It takes --theme, --quiet"],
  [{ theme: true as const }, '--theme needs a value: --theme=…'],
  [{ quiet: 'yes' }, "--quiet doesn't take a value"],
])('rejects %j', (flags, message) => {
  expect(() => checkFlags(shot, flags)).toThrow(message)
})

it('makes the help from the commands', () => {
  expect(
    formatHelp('app', [{ title: 'Looking', commands: [shot] }]).split('\n')
  ).toEqual([
    'Usage: app <command>',
    '',
    'Looking',
    '  shot [name]                Pictures of the window',
    '                             in both themes',
    '                             --theme=…  light or dark',
    '                             --quiet  print nothing',
  ])
})
