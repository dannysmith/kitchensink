import type { HotkeyChord } from '@tanstack/react-hotkeys'
import type { LucideIcon } from 'lucide-react'

import { findCommand } from '@/stores/commandStore'

import { toastError } from './toast'

/**
 * Something the user can do. The palette, the shortcuts, the native menu, buttons and
 * agents all work from the same one. `docs/developer/commands.md` has how to add one.
 */
interface CommandDefinition {
  /** In title case, as it's shown in the menu bar next to macOS's own */
  label: string
  /** The heading it's under in the palette and the list of shortcuts */
  group: 'View' | 'Theme' | 'Help' | 'Developer'
  icon?: LucideIcon
  shortcut?: HotkeyChord
  /** Other words to find it by */
  keywords?: string
  /** If false, the menu greys it out, the palette hides it, and its shortcut does nothing */
  enabled?: boolean
  /** Whether it's ticked, for a command that chooses or switches something */
  checked?: boolean
  /** If false, the palette leaves it out */
  inPalette?: boolean
  /** If this throws or rejects, the user is told */
  run: () => void | Promise<void>
}

/** Commands by id. Ids are in kebab case. */
export type CommandDefinitions = Record<string, CommandDefinition>

export type Command = CommandDefinition & { id: string }

/** Does what the command does, if it can be done now. */
export async function runCommand(command: Command) {
  if (command.enabled === false) return
  try {
    await command.run()
  } catch (error) {
    toastError(`“${command.label}” didn't work`, error)
  }
}

/** Runs the command with an id, if there is one. */
export async function runCommandById(id: string) {
  const command = findCommand(id)
  if (command) await runCommand(command)
}

/** Puts commands under their headings, in the order each heading first comes up. */
export function groupCommands(commands: Command[]) {
  const groups = Map.groupBy(commands, command => command.group)
  return [...groups].map(([value, items]) => ({ value, items }))
}

/** Whether every word of a search is somewhere in the command, in any order. */
export function matchesSearch(command: Command, search: string): boolean {
  const { label, group, keywords = '' } = command
  const text = `${label} ${group} ${keywords}`.toLowerCase()
  return search
    .toLowerCase()
    .split(/\s+/)
    .every(word => text.includes(word))
}
