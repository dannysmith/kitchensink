import { Activity, type ComponentType } from 'react'

import { IconTabsList } from '@/components/controls/IconTabsList'
import { DishPanel } from '@/components/dishes/DishPanel'
import { ErrorBoundary } from '@/components/errors/ErrorBoundary'
import { ExampleForm } from '@/components/form/ExampleForm'
import { Tabs, TabsContent } from '@/components/ui/tabs'
import { RIGHT_PANELS, type RightPanelId } from '@/config/right-panels'
import { useUiStore } from '@/stores/uiStore'

const PANELS: Record<RightPanelId, ComponentType> = {
  dish: DishPanel,
  form: FormPanel,
}

const TABS = RIGHT_PANELS.map(({ id, label, icon }) => ({
  value: id,
  label,
  icon,
}))

/**
 * The panels listed in `config/right-panels.ts`, behind tabs. They're never unmounted, so
 * each keeps its state and how far it's scrolled. While one can't be seen, `Activity`
 * stops its effects and its subscriptions, so it does no work.
 */
export function RightSidebar() {
  const open = useUiStore(state => state.sidebars.right)
  const current = useUiStore(state => state.rightPanel)

  return (
    <aside aria-label="Details" className="h-full">
      <Tabs
        value={current}
        onValueChange={(panel: RightPanelId) =>
          useUiStore.getState().showRightPanel(panel)
        }
        className="h-full gap-0"
      >
        <div className="border-b p-2">
          <IconTabsList tabs={TABS} />
        </div>
        {RIGHT_PANELS.map(({ id }) => {
          const Panel = PANELS[id]
          return (
            <TabsContent
              key={id}
              value={id}
              keepMounted
              className="min-h-0 overflow-y-auto"
            >
              <Activity mode={open && id === current ? 'visible' : 'hidden'}>
                <ErrorBoundary>
                  <Panel />
                </ErrorBoundary>
              </Activity>
            </TabsContent>
          )
        })}
      </Tabs>
    </aside>
  )
}

function FormPanel() {
  return (
    <div className="p-4">
      <ExampleForm />
    </div>
  )
}
