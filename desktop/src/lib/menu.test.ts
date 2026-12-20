import type { MenuItemOptions } from '@tauri-apps/api/menu'
import { beforeAll, beforeEach, expect, it, vi } from 'vitest'

import { useCommandStore } from '@/stores/commandStore'

import type { CommandDefinitions } from './commands'
import { connectMenu } from './menu'

vi.mock('@/config/menu', () => {
  const menu = [{ label: 'View', items: ['turn-on-tap', 'hot-water', 'Copy'] }]
  return { MAC_MENU: menu, LINUX_MENU: menu }
})

// Stands in for the native menu, and keeps what would be sent to Rust
const { items, calls } = vi.hoisted(() => ({
  items: new Map<string, MenuItemOptions>(),
  calls: [] as unknown[][],
}))
vi.mock('@tauri-apps/api/menu', () => {
  class Item {
    static new(options: MenuItemOptions) {
      if (options.text) items.set(options.text, options)
      return Promise.resolve(new this(options.text))
    }
    readonly name: string | undefined
    constructor(name: string | undefined) {
      this.name = name
    }
    setText = (text: string) => void calls.push([this.name, text])
    setEnabled = (enabled: boolean) => void calls.push([this.name, { enabled }])
    setChecked = (checked: boolean) => void calls.push([this.name, { checked }])
    setAsAppMenu = () => {}
  }
  return {
    Menu: class extends Item {},
    Submenu: class extends Item {},
    MenuItem: class extends Item {},
    CheckMenuItem: class extends Item {},
    PredefinedMenuItem: class extends Item {},
  }
})

const run = vi.fn()
const COMMANDS = {
  'turn-on-tap': {
    label: 'Turn On the Tap',
    group: 'View',
    shortcut: 'Mod+T',
    run,
  },
  'hot-water': { label: 'Hot Water', group: 'View', checked: true, run },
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
  calls.length = 0
  run.mockReset()
})

it('makes an item from each command', () => {
  expect(items.get('Turn On the Tap')).toMatchObject({
    accelerator: 'CmdOrCtrl+T',
    enabled: true,
  })
  expect(items.get('Hot Water')).toMatchObject({ checked: true })
})

it('changes only what a command changed', async () => {
  await setCommands({
    ...COMMANDS,
    'turn-on-tap': {
      ...COMMANDS['turn-on-tap'],
      label: 'Turn Off the Tap',
      enabled: false,
    },
  })
  expect(calls).toEqual([
    ['Turn On the Tap', 'Turn Off the Tap'],
    ['Turn On the Tap', { enabled: false }],
  ])
})

it('greys out commands that have gone', async () => {
  await setCommands({})
  expect(calls).toEqual([
    ['Turn On the Tap', { enabled: false }],
    ['Hot Water', { enabled: false }],
  ])
})

it("puts a tick back if the click took it off and the command didn't", async () => {
  items.get('Hot Water')?.action?.('')
  await caughtUp()
  expect(run).toHaveBeenCalledOnce()
  expect(calls).toEqual([['Hot Water', { checked: true }]])
})
