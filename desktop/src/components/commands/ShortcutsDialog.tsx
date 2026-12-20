import { Shortcut } from '@/components/controls/Shortcut'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { type Command, groupCommands } from '@/lib/commands'

interface ShortcutsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  commands: Command[]
}

/** Every command that has a keyboard shortcut. */
export function ShortcutsDialog({
  open,
  onOpenChange,
  commands,
}: ShortcutsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        <ShortcutList commands={commands} />
      </DialogContent>
    </Dialog>
  )
}

/** Apart from the dialog, which unmounts it while it's closed, so it does no work then. */
function ShortcutList({ commands }: { commands: Command[] }) {
  const groups = groupCommands(commands.filter(command => command.shortcut))
  return (
    <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto">
      {groups.map(group => (
        <section key={group.value}>
          <h3 className="text-xs text-muted-foreground">{group.value}</h3>
          <dl className="divide-y">
            {group.items.map(({ id, label, shortcut }) => (
              <div key={id} className="flex items-center justify-between py-2">
                <dt>{label}</dt>
                <dd>{shortcut && <Shortcut keys={shortcut} />}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}
