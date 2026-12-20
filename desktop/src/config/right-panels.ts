import { ClipboardListIcon, UtensilsIcon } from 'lucide-react'

/**
 * The right sidebar's panels, in order. Each has a tab, a command, a shortcut and a menu
 * item. What each one shows is in `windows/main/RightSidebar.tsx`.
 */
export const RIGHT_PANELS = [
  { id: 'dish', label: 'Dish', icon: UtensilsIcon, shortcut: 'Mod+2' },
  { id: 'form', label: 'Form', icon: ClipboardListIcon, shortcut: 'Mod+3' },
] as const

export type RightPanelId = (typeof RIGHT_PANELS)[number]['id']

/** The command that shows or hides a panel. */
export const panelCommandId = (id: RightPanelId) =>
  `toggle-${id}-panel` as const
