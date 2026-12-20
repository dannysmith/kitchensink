import { detectPlatform, useHotkeys } from '@tanstack/react-hotkeys'
import { useEffect } from 'react'

import { useAppCommands } from '@/hooks/useAppCommands'
import { useCommands } from '@/hooks/useCommands'
import { runCommand } from '@/lib/commands'
import { connectMenu } from '@/lib/menu'
import { useCommandStore } from '@/stores/commandStore'

/**
 * Adds the app's commands, and makes the shortcuts and the native menu from all there are.
 * It shows nothing, and is a component so that a change to a command renders only this.
 */
export function Commands() {
  useCommands(useAppCommands())
  const commands = useCommandStore(state => state.commands)

  useHotkeys(
    commands.flatMap(command =>
      command.shortcut
        ? {
            hotkey: command.shortcut,
            callback: () => void runCommand(command),
            options: {
              enabled: command.enabled !== false,
              ignoreInputs: command.whileTyping === false ? true : 'auto',
            },
          }
        : []
    )
  )

  useEffect(() => {
    if (detectPlatform() !== 'windows') return connectMenu()
  }, [])

  return null
}
