import { installAgentBridge } from '@/lib/agent-bridge/install'
import { commands } from '@/lib/bindings'
import { debugCommands } from '@/lib/debug'
import { PLATFORM } from '@/lib/platform'
import { useCommandStore } from '@/stores/commandStore'
import { useUiStore } from '@/stores/uiStore'

// Not from a component, so they're still there when the window has crashed
useCommandStore.getState().setList('debug', debugCommands)

void commands.debugLookLike(PLATFORM)

/** What agents can do in this window, for the commands in `scripts/app/commands/app.ts`. */
export const agentActions = {
  /** Shows only these sidebars. */
  showSidebars(left: boolean, right: boolean) {
    const { showSidebar } = useUiStore.getState()
    showSidebar('left', left)
    showSidebar('right', right)
  },
}

installAgentBridge({
  state: { sidebars: () => useUiStore.getState().sidebars },
  actions: agentActions,
})
