import {
  type LucideIcon,
  PanelTopIcon,
  SettingsIcon,
  WrenchIcon,
} from 'lucide-react'
import type { ComponentType } from 'react'

import { AdvancedPane } from '@/components/settings/AdvancedPane'
import { GeneralPane } from '@/components/settings/GeneralPane'
import { QuickPanePane } from '@/components/settings/QuickPanePane'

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
    id: 'quick-pane',
    label: 'Quick Pane',
    icon: PanelTopIcon,
    Component: QuickPanePane,
  },
  {
    id: 'advanced',
    label: 'Advanced',
    icon: WrenchIcon,
    Component: AdvancedPane,
  },
]
