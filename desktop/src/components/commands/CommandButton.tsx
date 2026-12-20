import { IconButton } from '@/components/controls/IconButton'
import type { AppCommandId } from '@/hooks/useAppCommands'
import { runCommand } from '@/lib/commands'
import type { DishCommandId } from '@/lib/dishes'
import { useCommandStore } from '@/stores/commandStore'

/** A button for a command that has an icon, with its label and shortcut in a tooltip. */
export function CommandButton({ id }: { id: AppCommandId | DishCommandId }) {
  const command = useCommandStore(state =>
    state.commands.find(command => command.id === id)
  )
  if (!command?.icon) return null

  return (
    <IconButton
      label={command.label}
      shortcut={command.shortcut}
      disabled={command.enabled === false}
      {...(command.checked !== undefined && { pressed: command.checked })}
      // Focus stays where the user's typing, as it does with a Mac toolbar
      onMouseDown={event => event.preventDefault()}
      onClick={() => void runCommand(command)}
    >
      <command.icon />
    </IconButton>
  )
}
