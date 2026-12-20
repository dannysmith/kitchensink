import type { PredefinedMenuItemOptions } from '@tauri-apps/api/menu'

import type { AppCommandId } from '@/hooks/useAppCommands'

/** The system's own items, such as Copy and Quit, which work by themselves. */
export type SystemItem =
  | Extract<PredefinedMenuItemOptions['item'], string>
  | 'About'

interface Submenu {
  label: string
  /** Ids of commands, which are in kebab case, and the system's items, in capitals */
  items: (AppCommandId | SystemItem)[]
}

/** The native menu. macOS shows the app's own name in place of the first label. */
export const MENU: Submenu[] = [
  {
    label: 'Kitchen Sink',
    items: [
      'About',
      'Separator',
      'Services',
      'Separator',
      'Hide',
      'HideOthers',
      'ShowAll',
      'Separator',
      'Quit',
    ],
  },
  { label: 'File', items: ['CloseWindow'] },
  {
    label: 'Edit',
    items: ['Undo', 'Redo', 'Separator', 'Cut', 'Copy', 'Paste', 'SelectAll'],
  },
  {
    label: 'View',
    items: [
      'command-palette',
      'Separator',
      'toggle-left-sidebar',
      'toggle-right-sidebar',
      'Separator',
      'theme-system',
      'theme-light',
      'theme-dark',
      'Separator',
      'Fullscreen',
    ],
  },
  {
    label: 'Window',
    items: ['Minimize', 'Zoom', 'Separator', 'BringAllToFront'],
  },
  {
    label: 'Help',
    items: [
      'open-website',
      'keyboard-shortcuts',
      'Separator',
      'open-log-folder',
    ],
  },
]
