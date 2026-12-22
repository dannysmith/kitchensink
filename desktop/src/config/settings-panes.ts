import {
  CircleUserIcon,
  PanelTopIcon,
  SettingsIcon,
  WrenchIcon,
} from 'lucide-react'

/** The settings dialog's panes, in order. What each one shows is in `SettingsDialog.tsx`. */
export const SETTINGS_PANES = [
  { id: 'general', label: 'General', icon: SettingsIcon },
  { id: 'account', label: 'Account', icon: CircleUserIcon },
  { id: 'quick-pane', label: 'Quick Pane', icon: PanelTopIcon },
  { id: 'advanced', label: 'Advanced', icon: WrenchIcon },
] as const

export type SettingsPaneId = (typeof SETTINGS_PANES)[number]['id']
