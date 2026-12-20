import { beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { useCommandStore } from '@/stores/commandStore'
import { clickMenuItem, nativeMenu } from '@/test/native'

import type { CommandDefinitions } from './commands'
import { connectMenu } from './menu'

const run = vi.fn()
// Two of the commands in the real menu
const COMMANDS = {
  'toggle-left-sidebar': {
    label: 'Hide Left Sidebar',
    group: 'View',
    shortcut: 'Mod+1',
    run,
  },
  'theme-dark': { label: 'Dark Theme', group: 'Theme', checked: true, run },
} satisfies CommandDefinitions

/** Changes the commands, and waits for the menu to have caught up. */
async function setCommands(definitions: CommandDefinitions) {
  useCommandStore.getState().setList('test', definitions)
  await caughtUp()
}
const caughtUp = () => new Promise(resolve => setTimeout(resolve))

beforeAll(async () => {
  await setCommands(COMMANDS)
  connectMenu()
  await caughtUp()
})

beforeEach(async () => {
  await setCommands(COMMANDS)
  nativeMenu.changes.length = 0
  run.mockReset()
})

it('makes an item from each command', () => {
  expect(nativeMenu.items.get('Hide Left Sidebar')).toMatchObject({
    accelerator: 'CmdOrCtrl+1',
    enabled: true,
  })
  expect(nativeMenu.items.get('Dark Theme')).toMatchObject({ checked: true })
})

it('changes only what a command changed', async () => {
  await setCommands({
    ...COMMANDS,
    'toggle-left-sidebar': {
      ...COMMANDS['toggle-left-sidebar'],
      label: 'Show Left Sidebar',
      enabled: false,
    },
  })
  expect(nativeMenu.changes).toEqual([
    ['Hide Left Sidebar', 'Show Left Sidebar'],
    ['Hide Left Sidebar', { enabled: false }],
  ])
})

it('greys out commands that have gone', async () => {
  await setCommands({})
  expect(nativeMenu.changes).toEqual([
    ['Hide Left Sidebar', { enabled: false }],
    ['Dark Theme', { enabled: false }],
  ])
})

it("puts a tick back if the click took it off and the command didn't", async () => {
  clickMenuItem('Dark Theme')
  await caughtUp()
  expect(run).toHaveBeenCalledOnce()
  expect(nativeMenu.changes).toEqual([['Dark Theme', { checked: true }]])
})
