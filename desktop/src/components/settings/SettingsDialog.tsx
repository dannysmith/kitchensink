import type { ComponentType } from 'react'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SETTINGS_PANES, type SettingsPaneId } from '@/config/settings-panes'
import { useUiStore } from '@/stores/uiStore'

import { AccountPane } from './AccountPane'
import { AdvancedPane } from './AdvancedPane'
import { GeneralPane } from './GeneralPane'
import { QuickPanePane } from './QuickPanePane'

const PANES: Record<SettingsPaneId, ComponentType> = {
  general: GeneralPane,
  account: AccountPane,
  'quick-pane': QuickPanePane,
  advanced: AdvancedPane,
}

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** The app's settings. Each is saved as it's changed, so there's nothing to confirm. */
export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  // In the store, so a command can open it at a pane, and it opens where it was left
  const pane = useUiStore(state => state.settingsPane)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[min(36rem,80vh)] max-w-3xl overflow-hidden p-0">
        <Tabs
          orientation="vertical"
          value={pane}
          onValueChange={(pane: SettingsPaneId) =>
            useUiStore.getState().showSettings(pane)
          }
          className="min-h-0 gap-0"
        >
          <div className="w-44 shrink-0 space-y-3 border-r bg-muted p-3">
            <DialogTitle className="px-2 pt-1">Settings</DialogTitle>
            <TabsList activateOnFocus className="w-full p-0">
              {SETTINGS_PANES.map(({ id, label, icon: Icon }) => (
                <TabsTrigger key={id} value={id}>
                  <Icon />
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {SETTINGS_PANES.map(({ id, label }) => {
            const Pane = PANES[id]
            return (
              <TabsContent
                key={id}
                value={id}
                className="min-w-0 space-y-6 overflow-y-auto p-6"
              >
                <h2 className="text-base leading-none font-medium">{label}</h2>
                <Pane />
              </TabsContent>
            )
          })}
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
