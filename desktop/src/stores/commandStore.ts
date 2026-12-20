import { create } from 'zustand'

import type { Command, CommandDefinitions } from '@/lib/commands'

interface CommandState {
  /** Every command there is now, including any that can't be run */
  commands: Command[]
  /** The same commands, by what added them */
  lists: Record<string, Command[]>
}

interface CommandActions {
  /** Adds a list of commands, or replaces the one from the same source. */
  setList: (source: string, definitions: CommandDefinitions) => void
  removeList: (source: string) => void
}

/** The window's commands. Components add theirs with `useCommands`. */
export const useCommandStore = create<CommandState & CommandActions>(
  (set, get) => {
    const update = (lists: CommandState['lists']) =>
      set({ lists, commands: Object.values(lists).flat() })

    return {
      commands: [],
      lists: {},

      setList(source, definitions) {
        const commands = Object.entries(definitions).map(
          ([id, definition]) => ({ id, ...definition })
        )
        update({ ...get().lists, [source]: commands })
      },
      removeList(source) {
        const { [source]: _, ...lists } = get().lists
        update(lists)
      },
    }
  }
)

/** The command with an id, as it is now. */
export const findCommand = (id: string) =>
  useCommandStore.getState().commands.find(command => command.id === id)
