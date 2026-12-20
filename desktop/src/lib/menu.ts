import { detectPlatform } from '@tanstack/react-hotkeys'
import { defaultWindowIcon, getName, getVersion } from '@tauri-apps/api/app'
import {
  type AboutMetadata,
  CheckMenuItem,
  Menu,
  MenuItem,
  PredefinedMenuItem,
  Submenu,
} from '@tauri-apps/api/menu'

import { LINUX_MENU, MAC_MENU, type SystemItem } from '@/config/menu'
import { findCommand, useCommandStore } from '@/stores/commandStore'

import {
  type Command,
  type CommandDefinitions,
  runCommand,
  runCommandById,
} from './commands'
import { logCaught } from './log-uncaught'

/** A command's menu item, and how it looks now. */
interface CommandItem {
  item: MenuItem | CheckMenuItem
  label: string
  enabled: boolean
  checked: boolean | undefined
}

const commandItems = new Map<string, CommandItem>()

let built = false
let syncing = Promise.resolve()

/**
 * Builds the native menu from `config/menu.ts`, for macOS or Linux, and keeps its items matching their
 * commands until the function it returns is called.
 */
export function connectMenu() {
  void sync()
  return useCommandStore.subscribe(() => void sync())
}

/** One at a time, so the menu ends up with the last change. */
function sync() {
  syncing = syncing
    .then(() => (built ? updateItems() : build()))
    .catch(error => logCaught("Couldn't update the menu", error))
  return syncing
}

async function build() {
  // The real platform, even when a dev build looks like another
  const isMac = detectPlatform() === 'mac'
  const layout = isMac ? MAC_MENU : LINUX_MENU
  const submenus = await Promise.all(
    layout.map(async ({ label, items }) =>
      Submenu.new({
        text: label,
        items: await Promise.all(
          items.map(id => {
            const command = findCommand(id)
            return command ? commandItem(command) : systemItem(id as SystemItem)
          })
        ),
      })
    )
  )
  const menu = await Menu.new({ items: submenus })
  await menu.setAsAppMenu()
  built = true

  if (!isMac) return
  // macOS adds its own items to these two: the open windows, and a search
  const named = (label: string) =>
    submenus[layout.findIndex(submenu => submenu.label === label)]
  await named('Window')?.setAsWindowsMenuForNSApp()
  await named('Help')?.setAsHelpMenuForNSApp()
}

async function commandItem(command: Command) {
  const { id, label, enabled = true, checked } = command
  const item = await newItem(command, () => void clicked(id))
  commandItems.set(id, { item, label, enabled, checked })
  return item
}

/** An item for a command, for any native menu. */
function newItem(command: Command, action: () => void) {
  const { label, shortcut, enabled = true, checked } = command
  // No id, so that Tauri makes one up. It has one click handler for each id, so another
  // menu with the same command in it would take this item's away when it closed
  const options = {
    text: label,
    enabled,
    ...(shortcut && { accelerator: shortcut.replace('Mod', 'CmdOrCtrl') }),
    action,
  }
  return checked === undefined
    ? MenuItem.new(options)
    : CheckMenuItem.new({ ...options, checked })
}

async function systemItem(item: SystemItem) {
  if (item !== 'About') return PredefinedMenuItem.new({ item })
  return PredefinedMenuItem.new({ item: { About: await aboutPanel() } })
}

/** What macOS's standard About panel shows. The copyright comes from the app's bundle. */
async function aboutPanel(): Promise<AboutMetadata> {
  const [name, version] = await Promise.all([getName(), getVersion()])
  // A dev build has no bundle to get the icon from, and would show a folder. This is
  // the first PNG in tauri.conf.json
  const icon = import.meta.env.DEV ? await defaultWindowIcon() : null
  return {
    name,
    version,
    // Or it's the version again, in brackets
    shortVersion: '',
    ...(icon && { icon }),
  }
}

/** Changes only what's different, because every change is a call to Rust. */
async function updateItems() {
  for (const [id, shown] of commandItems) {
    const { item } = shown
    const command = findCommand(id)
    const { label = shown.label, checked = shown.checked } = command ?? {}
    // A command that's gone can't be run, as when the window has crashed
    const enabled = command ? command.enabled !== false : false

    if (label !== shown.label) await item.setText(label)
    if (enabled !== shown.enabled) await item.setEnabled(enabled)
    if (checked !== shown.checked && item instanceof CheckMenuItem) {
      await item.setChecked(checked ?? false)
    }
    commandItems.set(id, { item, label, enabled, checked })
  }
}

async function clicked(id: string) {
  // The click ticked or unticked it by itself, which may not be what the command does
  const shown = commandItems.get(id)
  if (shown?.item instanceof CheckMenuItem) shown.checked = !shown.checked

  await runCommandById(id)
  await sync()
}

let contextMenu: Menu | undefined

/** Opens a native menu of commands where the mouse is. */
export async function showContextMenu(definitions: CommandDefinitions) {
  // The last one isn't freed until now, because a click reaches its command only after
  // the menu has closed
  void contextMenu?.close()

  const commands = Object.entries(definitions).map(([id, definition]) => ({
    id,
    ...definition,
  }))
  const items = await Promise.all(
    commands.map(command => newItem(command, () => void runCommand(command)))
  )
  contextMenu = await Menu.new({ items })
  await contextMenu.popup()
}
