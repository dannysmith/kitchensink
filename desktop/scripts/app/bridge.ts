// Talks to the running dev app, through the bridge in src-tauri/src/agent_bridge, and
// to `window.__agentBridge` in its windows (src/lib/agent-bridge).
import { readFile } from 'node:fs/promises'

import type { pageApi } from '../../src/lib/agent-bridge/page'
import type { agentActions } from '../../src/windows/main/dev'
import { CliError } from '../lib/cli'
import { devApp } from '../lib/dev-app'

export interface WindowInfo {
  label: string
  title: string
  width: number
  height: number
  scale: number
  theme: string
  visible: boolean
  focused: boolean
}

interface Routes {
  'GET /app': [undefined, { name: string; version: string; pid: number }]
  'GET /windows': [undefined, WindowInfo[]]
  'POST /eval': [{ js: string; timeoutMs: number }, unknown]
  'POST /snapshot': [{ path: string }, { width: number; height: number }]
  'POST /window': [
    {
      size?: [number, number]
      theme?: string
      url?: string
      reload?: boolean
    },
    WindowInfo,
  ]
}

/** What can be called in a window: anything on any page, and the main window's own. */
type PageFunctions = typeof pageApi &
  typeof agentActions & { state: () => Record<string, unknown> }

const NOT_RUNNING = `The dev app isn't running. \`bun run tauri:dev\` in ${devApp.desktop} starts it`

/** The window everything below acts on, from `--window`. */
let target = 'main'
export function actOn(label: string) {
  target = label
}

/** How to reach the app, or null if it isn't running. */
async function findApp() {
  const file = await readFile(devApp.bridgeFile, 'utf8').catch(() => null)
  if (!file) return null
  const app = JSON.parse(file) as { port: number; token: string; pid: number }
  // An app that was killed leaves its file behind
  return isRunning(app.pid) ? app : null
}

function isRunning(pid: number) {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    // It's there, but this process isn't allowed to signal it
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

/** Calls the bridge itself. */
export async function call<Route extends keyof Routes>(
  route: Route,
  body?: Routes[Route][0]
): Promise<Routes[Route][1]> {
  const app = await findApp()
  if (!app) throw new CliError(NOT_RUNNING)

  const [method, path] = route.split(' ') as [string, string]
  const response = await fetch(`http://127.0.0.1:${app.port}${path}`, {
    method,
    headers: { 'x-agent-bridge-token': app.token },
    ...(body && { body: JSON.stringify({ window: target, ...body }) }),
  }).catch(() => {
    throw new CliError(
      `The dev app is running, but its bridge on port ${app.port} doesn't answer. It may be restarting`
    )
  })
  const reply = (await response.json()) as
    | { ok: true; value: Routes[Route][1] }
    | { ok: false; error: string }
  if (!reply.ok) throw new CliError(reply.error)
  return reply.value
}

/** The window `--window` names, or the main one. */
export async function windowInfo(): Promise<WindowInfo> {
  const windows = await call('GET /windows')
  const found = windows.find(({ label }) => label === target)
  if (found) return found
  const labels = windows.map(({ label }) => label).join(', ')
  throw new CliError(`There's no "${target}" window. There is: ${labels}`)
}

/** Runs JavaScript in the window, as the body of an async function. */
export const evaluate = (js: string, timeoutMs = 10_000) =>
  call('POST /eval', { js, timeoutMs })

/** Calls one of the functions on the window's `__agentBridge`. */
export async function callPage<Name extends keyof PageFunctions>(
  name: Name,
  ...args: Parameters<PageFunctions[Name]>
): Promise<Awaited<ReturnType<PageFunctions[Name]>>> {
  const result = await evaluate(
    `const bridge = window.__agentBridge
     if (!bridge) throw new Error("The page hasn't loaded, or failed to. See \`app logs\`")
     if (!bridge.${name}) throw new Error("The ${target} window has no ${name}")
     return bridge.withFrames(() => bridge.${name}(...${toJs(args)}))`,
    60_000
  )
  return result as Awaited<ReturnType<PageFunctions[Name]>>
}

/** Runs one of the app's commands, and gives its label. */
export async function runCommand(id: string) {
  try {
    return await callPage('runCommand', id)
  } catch (error) {
    // A command that reloads the page takes its own answer with it
    if (!String(error).includes('the page reloaded')) throw error
    await waitForPage()
    return id
  }
}

/** Loads another page, or the same one again, and waits until it's ready. */
export async function navigate(to: { url: string } | { reload: true }) {
  // The page that's there now is marked, so one without the mark is the new one
  await evaluate('window.__agentBridgeOldPage = true')
  await call('POST /window', to)
  await waitForPage('!window.__agentBridgeOldPage')
}

/** Waits until the app answers. With `restarted`, only a new run of it counts. */
export async function waitForApp(restarted: boolean, timeoutMs: number) {
  const before = restarted ? await findApp() : null
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const app = await findApp()
    if (app && app.pid !== before?.pid) {
      await waitForPage()
      return
    }
    await Bun.sleep(250)
  }
  throw new CliError(
    restarted
      ? `The dev app hadn't restarted after ${timeoutMs}ms. If it should have, look for a compile error in \`app logs --source=dev\``
      : NOT_RUNNING
  )
}

async function waitForPage(condition = 'true') {
  const deadline = Date.now() + 15_000
  while (Date.now() < deadline) {
    try {
      if (await evaluate(`return ${condition}`)) {
        await callPage('idle')
        return
      }
    } catch {
      // It's still loading, or it reloaded again
    }
    await Bun.sleep(100)
  }
  throw new CliError("The page hadn't loaded after 15s. See `app logs`")
}

/** JSON is JavaScript, but for a few characters that can end a script or a line. */
function toJs(value: unknown) {
  return JSON.stringify(value).replace(
    /[<>/\u2028\u2029]/g,
    c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`
  )
}
