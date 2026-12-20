import { DropletsIcon, SparklesIcon, TrashIcon } from 'lucide-react'
import { useState } from 'react'

import { CommandPalette } from '@/components/commands/CommandPalette'
import { ShortcutsDialog } from '@/components/commands/ShortcutsDialog'
import { Button } from '@/components/ui/button'
import type { Command } from '@/lib/commands'

import type { SectionProps } from './sections'

const run = () => {}
const COMMANDS: Command[] = [
  {
    id: 'wash-up',
    label: 'Wash Up',
    group: 'View',
    icon: DropletsIcon,
    shortcut: 'Mod+U',
    run,
  },
  {
    id: 'rinse-first',
    label: 'Rinse First',
    group: 'View',
    icon: SparklesIcon,
    checked: true,
    run,
  },
  {
    id: 'smash-plates',
    label: 'Smash the Plates',
    group: 'Help',
    icon: TrashIcon,
    shortcut: 'Mod+Shift+Backspace',
    run,
  },
]

export function PaletteExample({ alone }: SectionProps) {
  const [open, setOpen] = useState(alone)
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Command palette
      </Button>
      <CommandPalette open={open} onOpenChange={setOpen} commands={COMMANDS} />
    </>
  )
}

export function ShortcutsExample({ alone }: SectionProps) {
  const [open, setOpen] = useState(alone)
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Keyboard shortcuts
      </Button>
      <ShortcutsDialog open={open} onOpenChange={setOpen} commands={COMMANDS} />
    </>
  )
}
