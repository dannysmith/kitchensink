import { IconButton } from '@/components/controls/IconButton'
import { type Command, runCommand } from '@/lib/commands'

/** A button for a command, with its label and shortcut in a tooltip. It has to have an icon. */
export function CommandButton({ command }: { command: Command }) {
  if (!command.icon) return null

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
