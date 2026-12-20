import { homedir } from 'node:os'
import path from 'node:path'

import dev from '../../src-tauri/tauri.dev.conf.json'

const desktop = path.join(import.meta.dirname, '../..')
const home = homedir()

/**
 * The dev app that belongs to this checkout. Anything that needs to know which one
 * that is, or where it keeps things, asks here.
 */
export const devApp = {
  ...dev,
  /** The folder this product is in */
  desktop,
  /** Where the running app says how to reach its agent bridge */
  bridgeFile: path.join(desktop, 'agent-bridge.local'),
  logs:
    process.platform === 'darwin'
      ? path.join(home, 'Library/Logs', dev.identifier)
      : path.join(home, '.local/share', dev.identifier, 'logs'),
  /** For files Danny may want to look at. It's gitignored */
  temporary: path.join(desktop, '../docs/tasks-todo/temporary'),
}
