import type { HotkeyChord } from '@tanstack/react-hotkeys'
import type { LucideIcon } from 'lucide-react'

import { COMMAND_GROUPS, type CommandGroup } from '@/config/command-groups'
import { findCommand } from '@/stores/commandStore'

import { events } from './bindings'
import { logCaught } from './log-uncaught'
import { toastError } from './toast'

/**
 * Something the user can do. The palette, the shortcuts, the native menu, buttons and
 * agents all work from the same one. `docs/developer/commands.md` has how to add one.
 */
export interface CommandDefinition {
  /** In title case, as it's shown in the menu bar next to macOS's own */
  label: string
  /** The heading it's under in the palette and the list of shortcuts */
  group: CommandGroup
  icon?: LucideIcon
  shortcut?: HotkeyChord
  /**
   * If false, its shortcut is left to a text field that has focus. For one that means
   * something there, such as ⌘⌫. Shortcuts without ⌘ or Ctrl always are
   */
  whileTyping?: boolean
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

/** Commands from their definitions, each with its id. */
export const toCommands = (definitions: CommandDefinitions): Command[] =>
  Object.entries(definitions).map(([id, definition]) => ({ id, ...definition }))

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

/** Runs the commands other windows ask this one to, by `run_command_in` in Rust. */
export async function connectCommandRequests() {
  try {
    await events.runCommand.listen(
      ({ payload }) => void runCommandById(payload)
    )
  } catch (error) {
    // It happens in a browser, where the styleguide can be open
    logCaught("Couldn't listen for commands", error)
  }
}

/** Puts commands under their headings, leaving out any with nothing under them. */
export function groupCommands(commands: Command[]) {
  return COMMAND_GROUPS.map(value => ({
    value,
    items: commands.filter(({ group }) => group === value),
  })).filter(({ items }) => items.length > 0)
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
