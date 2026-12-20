import { installAgentBridge } from '@/lib/agent-bridge/install'
import { BREAKAGES, type Breakage } from '@/lib/debug'
import { useUiStore } from '@/stores/uiStore'

/** What agents can do in this window, for the commands in `scripts/app/commands/app.ts`. */
export const agentActions = {
  /** Breaks something on purpose. A throw is left for the window to catch. */
  breakSomething(what: Breakage) {
    setTimeout(BREAKAGES[what].run)
  },
}

installAgentBridge({
  state: { sidebars: () => useUiStore.getState().sidebars },
  actions: agentActions,
})
