import { CommandPalette } from '@/components/commands/CommandPalette'
import { ShortcutsDialog } from '@/components/commands/ShortcutsDialog'
import { SettingsDialog } from '@/components/settings/SettingsDialog'
import { UpdateDialog } from '@/components/updates/UpdateDialog'
import { useCommandStore } from '@/stores/commandStore'
import { useUiStore } from '@/stores/uiStore'

/** The window's own dialogs. `uiStore` says which is open. */
export function Dialogs() {
  const commands = useCommandStore(state => state.commands)
  const dialog = useUiStore(state => state.dialog)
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
      <SettingsDialog open={dialog === 'settings'} onOpenChange={close} />
      <UpdateDialog open={dialog === 'update'} onOpenChange={close} />
    </>
  )
}
