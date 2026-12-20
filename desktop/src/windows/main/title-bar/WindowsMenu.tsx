import { useFormatForDisplay } from '@tanstack/react-hotkeys'
import { MenuIcon } from 'lucide-react'
import { Fragment } from 'react'

import { IconButton } from '@/components/controls/IconButton'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { WINDOWS_MENU } from '@/config/menu'
import { useAppVersionQuery } from '@/hooks/queries/useAppVersionQuery'
import { type Command, runCommand } from '@/lib/commands'
import { useCommandStore } from '@/stores/commandStore'

/** What the menu bar has on a Mac, for Windows, where there's nowhere to show one. */
export function WindowsMenu() {
  const commands = useCommandStore(state => state.commands)
  const { data: version } = useAppVersionQuery()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <IconButton label="Menu">
            <MenuIcon />
          </IconButton>
        }
      />
      <DropdownMenuContent align="end" className="w-64">
        {WINDOWS_MENU.map(ids => (
          <Fragment key={ids[0]}>
            <DropdownMenuGroup>
              {commands
                .filter(command => ids.some(id => id === command.id))
                .map(command => (
                  <CommandItem key={command.id} command={command} />
                ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </Fragment>
        ))}
        <DropdownMenuGroup>
          <DropdownMenuLabel>Kitchen Sink {version}</DropdownMenuLabel>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function CommandItem({ command }: { command: Command }) {
  const format = useFormatForDisplay()
  const { label, shortcut, checked, enabled } = command
  const props = {
    disabled: enabled === false,
    onClick: () => void runCommand(command),
  }
  if (checked !== undefined) {
    return (
      <DropdownMenuCheckboxItem checked={checked} {...props}>
        {label}
      </DropdownMenuCheckboxItem>
    )
  }
  return (
    <DropdownMenuItem {...props}>
      {label}
      {shortcut && (
        <DropdownMenuShortcut>{format(shortcut)}</DropdownMenuShortcut>
      )}
    </DropdownMenuItem>
  )
}
