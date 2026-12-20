import { copyConsoleToLog } from './console'
import { withFrames } from './frames'
import { pageApi } from './page'

/**
 * What one window adds for agents. `state` is merged into what `app state` prints, a
 * part for each key. `actions` are functions its own CLI commands can call.
 */
export interface AgentExtension {
  state?: Record<string, () => unknown>
  actions?: Record<string, (...args: never[]) => unknown>
}

declare global {
  interface Window {
    __agentBridge?: Record<string, (...args: never[]) => unknown>
  }
}

/**
 * Gives the window `window.__agentBridge`, which `bun run app` calls. Each window's
 * `dev.ts` calls this, in dev builds only. It's outside React, so it still works when
 * the window has crashed.
 */
export function installAgentBridge({
  state = {},
  actions = {},
}: AgentExtension = {}) {
  copyConsoleToLog()
  window.__agentBridge = {
    ...pageApi,
    ...actions,
    withFrames,
    state: () => ({
      ...pageApi.describePage(),
      ...Object.fromEntries(
        Object.entries(state).map(([name, read]) => [name, read()])
      ),
    }),
  }
}
