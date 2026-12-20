import { detectPlatform } from '@tanstack/react-hotkeys'

import { installAgentBridge } from '@/lib/agent-bridge/install'
import { commands } from '@/lib/bindings'
import { debugCommands } from '@/lib/debug'
import { PLATFORM } from '@/lib/platform'
import { useCommandStore } from '@/stores/commandStore'
import { useDishStore } from '@/stores/dishStore'
import { useUiStore } from '@/stores/uiStore'

// Not from a component, so they're still there when the window has crashed
useCommandStore.getState().setList('debug', debugCommands)

// Its frame goes back to normal each time the app starts
if (PLATFORM !== detectPlatform()) void commands.debugLookLike(PLATFORM)

/** What agents can do in this window, for the commands in `scripts/app/commands/app.ts`. */
export const agentActions = {
  /** Shows only these sidebars. */
  showSidebars(left: boolean, right: boolean) {
    const { showSidebar } = useUiStore.getState()
    showSidebar('left', left)
    showSidebar('right', right)
  },

  listDishes: () => commands.listDishes(),
  addDish: (text: string) => commands.addDish(text),

  showQuickPane: async (show: boolean) => {
    await (show ? commands.toggleQuickPane() : commands.hideQuickPane())
  },

  /** Puts the sink, and what's showing of it, in the same state every time. */
  async seed() {
    await commands.debugSeedDishes()
    useDishStore.getState().showFilter('all')
  },
}

installAgentBridge({
  state: {
    sidebars: () => useUiStore.getState().sidebars,
    rightPanel: () => useUiStore.getState().rightPanel,
    dishes: () => {
      const { filter, selectedId } = useDishStore.getState()
      return { filter, selectedId }
    },
  },
  actions: agentActions,
})
