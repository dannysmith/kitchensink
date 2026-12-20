import { detectPlatform, useHotkeys } from '@tanstack/react-hotkeys'
import { useEffect } from 'react'

import { CommandPalette } from '@/components/commands/CommandPalette'
import { ShortcutsDialog } from '@/components/commands/ShortcutsDialog'
import { useAppCommands } from '@/hooks/useAppCommands'
import { useCommands } from '@/hooks/useCommands'
import { runCommand } from '@/lib/commands'
import { connectMenu } from '@/lib/menu'
import { useCommandStore } from '@/stores/commandStore'
import { useUiStore } from '@/stores/uiStore'

/**
 * The app's commands, and what works from the list of them: the palette, the shortcuts
 * and the native menu. By itself, so a change to a command renders only this again.
 */
export function Commands() {
  useCommands(useAppCommands())
  const commands = useCommandStore(state => state.commands)
  const dialog = useUiStore(state => state.dialog)

  useHotkeys(
    commands.flatMap(command =>
      command.shortcut
        ? {
            hotkey: command.shortcut,
            callback: () => void runCommand(command),
            options: { enabled: command.enabled !== false },
          }
        : []
    )
  )

  useEffect(() => {
    if (detectPlatform() !== 'windows') return connectMenu()
  }, [])

  const close = () => useUiStore.getState().showDialog(null)
  return (
    <>
      <CommandPalette
        open={dialog === 'palette'}
        onOpenChange={close}
        commands={commands}
      />
      <ShortcutsDialog
        open={dialog === 'shortcuts'}
        onOpenChange={close}
        commands={commands}
      />
    </>
  )
}
