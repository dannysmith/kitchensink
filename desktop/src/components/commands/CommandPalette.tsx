import { Autocomplete } from '@base-ui/react/autocomplete'
import { CheckIcon, SearchIcon } from 'lucide-react'
import { useState } from 'react'

import { Shortcut } from '@/components/controls/Shortcut'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Empty, EmptyDescription } from '@/components/ui/empty'
import {
  type Command,
  groupCommands,
  matchesSearch,
  runCommand,
} from '@/lib/commands'

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  commands: Command[]
}

/** Finds a command by typing, and runs it. It has every one that can be run now. */
export function CommandPalette({
  open,
  onOpenChange,
  commands,
}: CommandPaletteProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Held by its top, so it doesn't move as the list gets shorter */}
      <DialogContent
        showCloseButton={false}
        className="top-1/5 max-w-lg translate-y-0 gap-0 overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Search commands={commands} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

type Group = ReturnType<typeof groupCommands>[number]

/** The field and the list. The dialog unmounts them as it closes, so each search starts empty. */
function Search({
  commands,
  onDone,
}: {
  commands: Command[]
  onDone: () => void
}) {
  const [search, setSearch] = useState('')
  const groups = groupCommands(
    commands.filter(
      ({ enabled, inPalette }) => enabled !== false && inPalette !== false
    )
  )

  return (
    <Autocomplete.Root
      open
      inline
      items={groups}
      itemToStringValue={(command: Command) => command.label}
      filter={matchesSearch}
      value={search}
      onValueChange={(value, { reason }) => {
        // Choosing a command would put its name in the field
        if (reason !== 'item-press') setSearch(value)
      }}
      autoHighlight="always"
      keepHighlight
    >
      <div className="flex items-center gap-2 border-b px-4">
        <SearchIcon className="size-4 shrink-0 text-icon" />
        <Autocomplete.Input
          aria-label="Search commands"
          placeholder="Type a command"
          className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      <Autocomplete.Empty>
        <Empty>
          <EmptyDescription>No commands match that</EmptyDescription>
        </Empty>
      </Autocomplete.Empty>
      <Autocomplete.List className="max-h-80 scroll-py-1 overflow-y-auto overscroll-contain p-1 data-empty:p-0">
        {(group: Group) => (
          <Autocomplete.Group key={group.value} items={group.items}>
            <Autocomplete.GroupLabel className="px-3 pt-2 pb-1 text-xs text-muted-foreground">
              {group.value}
            </Autocomplete.GroupLabel>
            <Autocomplete.Collection>
              {(command: Command) => (
                <Autocomplete.Item
                  key={command.id}
                  value={command}
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-sm select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                  onClick={() => {
                    onDone()
                    void runCommand(command)
                  }}
                >
                  <span className="flex size-4 items-center text-icon [&_svg]:size-4">
                    {command.icon && <command.icon />}
                  </span>
                  <span className="flex-1 truncate">{command.label}</span>
                  {command.checked && (
                    <>
                      <CheckIcon className="size-4" />
                      <span className="sr-only">(on)</span>
                    </>
                  )}
                  {command.shortcut && <Shortcut keys={command.shortcut} />}
                </Autocomplete.Item>
              )}
            </Autocomplete.Collection>
          </Autocomplete.Group>
        )}
      </Autocomplete.List>
    </Autocomplete.Root>
  )
}
