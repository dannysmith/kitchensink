import { type LucideIcon, SettingsIcon, WrenchIcon } from 'lucide-react'
import type { ComponentType } from 'react'

import { AdvancedPane } from '@/components/settings/AdvancedPane'
import { GeneralPane } from '@/components/settings/GeneralPane'

interface SettingsPane {
  id: string
  label: string
  icon: LucideIcon
  Component: ComponentType
}

/** The panes of the settings dialog, in order. */
export const SETTINGS_PANES: SettingsPane[] = [
  {
    id: 'general',
    label: 'General',
    icon: SettingsIcon,
    Component: GeneralPane,
  },
  {
    id: 'advanced',
    label: 'Advanced',
    icon: WrenchIcon,
    Component: AdvancedPane,
  },
]
