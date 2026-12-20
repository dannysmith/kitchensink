import type { ComponentType } from 'react'

import { Colours } from './Colours'
import { PaletteExample, ShortcutsExample } from './CommandExamples'
import { Controls } from './Controls'
import { Feedback } from './Feedback'
import { Fields } from './Fields'
import {
  AlertDialogExample,
  DialogExample,
  MenuExample,
  PopoverExample,
} from './Overlays'
import { SettingsExample } from './SettingsExample'
import { TypeAndShape } from './TypeAndShape'
import { UpdateExample } from './UpdateExample'

export interface SectionProps {
  /** Whether it's the only one on the page. If so, anything that opens is open */
  alone: boolean
}

interface Section {
  id: string
  title: string
  Component: ComponentType<SectionProps>
}

/**
 * Every page of the styleguide. Each one has to fit the window at its usual size, so
 * that a picture of it has everything in it.
 */
export const SECTIONS: Section[] = [
  { id: 'colours', title: 'Colours', Component: Colours },
  { id: 'type', title: 'Type, shape and motion', Component: TypeAndShape },
  { id: 'controls', title: 'Controls', Component: Controls },
  { id: 'fields', title: 'Forms', Component: Fields },
  { id: 'settings', title: 'Settings', Component: SettingsExample },
  { id: 'menu', title: 'Menu', Component: MenuExample },
  { id: 'popover', title: 'Popover', Component: PopoverExample },
  { id: 'dialog', title: 'Dialog', Component: DialogExample },
  { id: 'alert-dialog', title: 'Alert dialog', Component: AlertDialogExample },
  { id: 'palette', title: 'Command palette', Component: PaletteExample },
  {
    id: 'shortcuts',
    title: 'Keyboard shortcuts',
    Component: ShortcutsExample,
  },
  { id: 'update', title: 'Update dialog', Component: UpdateExample },
  { id: 'feedback', title: 'Feedback', Component: Feedback },
]
