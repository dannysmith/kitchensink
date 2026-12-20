import type { PredefinedMenuItemOptions } from '@tauri-apps/api/menu'

import type { AppCommandId } from '@/hooks/useAppCommands'

import { panelCommandId, RIGHT_PANELS } from './right-panels'

/** The system's own items, such as Copy and Quit, which work by themselves. */
export type SystemItem =
  | Extract<PredefinedMenuItemOptions['item'], string>
  | 'About'

export interface Submenu {
  label: string
  /** Ids of commands, which are in kebab case, and the system's items, in capitals */
  items: (AppCommandId | SystemItem)[]
}

const EDIT: Submenu = {
  label: 'Edit',
  items: ['Undo', 'Redo', 'Separator', 'Cut', 'Copy', 'Paste', 'SelectAll'],
}

const VIEW: AppCommandId[] = [
  'command-palette',
  'toggle-left-sidebar',
  'toggle-right-sidebar',
  ...RIGHT_PANELS.map(({ id }) => panelCommandId(id)),
]
const THEME: AppCommandId[] = ['theme-system', 'theme-light', 'theme-dark']
const HELP: AppCommandId[] = ['open-website', 'keyboard-shortcuts']

/** macOS shows the app's own name in place of the first label. */
export const MAC_MENU: Submenu[] = [
  {
    label: 'Kitchen Sink',
    items: [
      'About',
      'check-for-updates',
      'Separator',
      'settings',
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
  { label: 'File', items: ['new-dish', 'Separator', 'CloseWindow'] },
  EDIT,
  {
    label: 'View',
    items: [...VIEW, 'Separator', ...THEME, 'Separator', 'Fullscreen'],
  },
  {
    label: 'Window',
    items: ['Minimize', 'Zoom', 'Separator', 'BringAllToFront'],
  },
  { label: 'Help', items: [...HELP, 'Separator', 'open-log-folder'] },
]

/** Without the system's items that only a Mac has. They'd be there, but grey. */
export const LINUX_MENU: Submenu[] = [
  { label: 'File', items: ['new-dish', 'Separator', 'quit'] },
  { ...EDIT, items: [...EDIT.items, 'Separator', 'settings'] },
  {
    label: 'View',
    items: [...VIEW, 'Separator', ...THEME, 'Separator', 'toggle-full-screen'],
  },
  {
    label: 'Help',
    items: [
      ...HELP,
      'Separator',
      'open-log-folder',
      'Separator',
      'check-for-updates',
      'About',
    ],
  },
]

/** In the title bar, as one menu with a line between groups. */
export const WINDOWS_MENU: AppCommandId[][] = [
  ['new-dish'],
  [...VIEW, 'toggle-full-screen'],
  THEME,
  [...HELP, 'open-log-folder', 'check-for-updates'],
  ['settings', 'quit'],
]
