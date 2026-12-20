import { detectPlatform, useHotkeys } from '@tanstack/react-hotkeys'
import { useEffect } from 'react'

import { useAppCommands } from '@/hooks/useAppCommands'
import { useCommands } from '@/hooks/useCommands'
import { runCommand } from '@/lib/commands'
import { connectMenu } from '@/lib/menu'
import { useCommandStore } from '@/stores/commandStore'

/**
 * The app's commands, and the shortcuts and native menu made from every command there
 * is. It shows nothing. It's a component so that a change to a command renders only this.
 */
export function Commands() {
  return (
    <>
      <AppCommands />
      <ShortcutsAndMenu />
    </>
  )
}

/** Apart from what reads the commands, or adding them would render it again, for ever. */
function AppCommands() {
  useCommands(useAppCommands())
  return null
}

function ShortcutsAndMenu() {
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
