// Stand-ins for the parts of Tauri's API that open native windows and menus, which
// `setup.ts` puts in place for every test. Each keeps what it's asked to do.
import type { MenuItemOptions } from '@tauri-apps/api/menu'
import { vi } from 'vitest'

type Options = Partial<MenuItemOptions> & { items?: Item[]; checked?: boolean }

/** What's been asked of the native menus since the test started. */
export const nativeMenu = {
  /** Every item made, by its text, since the file's tests started */
  items: new Map<string, Options>(),
  /** Changes to items after they're made, as `[text, change]` */
  changes: [] as unknown[][],
  /** The items of each menu that popped up, by their text */
  popups: [] as (string | undefined)[][],
}

class Item {
  static new(options: Options = {}) {
    if (options.text) nativeMenu.items.set(options.text, options)
    return Promise.resolve(new this(options))
  }
  readonly options: Options
  constructor(options: Options) {
    this.options = options
  }
  setText = (text: string) =>
    void nativeMenu.changes.push([this.options.text, text])
  setEnabled = (enabled: boolean) =>
    void nativeMenu.changes.push([this.options.text, { enabled }])
  setChecked = (checked: boolean) =>
    void nativeMenu.changes.push([this.options.text, { checked }])
  setAsAppMenu = () => Promise.resolve()
  setAsWindowsMenuForNSApp = () => Promise.resolve()
  setAsHelpMenuForNSApp = () => Promise.resolve()
  close = () => Promise.resolve()
  popup = () => {
    const items = this.options.items ?? []
    nativeMenu.popups.push(items.map(item => item.options.text))
    return Promise.resolve()
  }
}

export const menuModule = {
  Menu: class extends Item {},
  Submenu: class extends Item {},
  MenuItem: class extends Item {},
  CheckMenuItem: class extends Item {},
  PredefinedMenuItem: class extends Item {},
}

/** Clicks a native menu item that's been made. */
export function clickMenuItem(text: string) {
  const item = nativeMenu.items.get(text)
  if (!item?.action) throw new Error(`No menu item says "${text}"`)
  item.action(text)
}

export const appModule = {
  getName: () => Promise.resolve('Kitchen Sink'),
  getVersion: () => Promise.resolve('1.2.3'),
  defaultWindowIcon: () => Promise.resolve(null),
}

/** The window every test is in. It's never full screen or maximised. */
export const nativeWindow = {
  isFullscreen: vi.fn(() => Promise.resolve(false)),
  isMaximized: vi.fn(() => Promise.resolve(false)),
  setFullscreen: vi.fn(() => Promise.resolve()),
  minimize: vi.fn(() => Promise.resolve()),
  toggleMaximize: vi.fn(() => Promise.resolve()),
  close: vi.fn(() => Promise.resolve()),
  onResized: () => Promise.resolve(() => {}),
  onFocusChanged: () => Promise.resolve(() => {}),
}

/** What Tauri's updater finds, and whether the app's been restarted into it. */
export const nativeUpdater = {
  /** The version `check()` finds, if there's one newer than 1.2.3 */
  available: null as string | null,
  /** What `check()` rejects with instead, such as when there's no network */
  failure: null as string | null,
  installed: false,
  restarted: false,
}

export const updaterModule = {
  check() {
    const { available, failure } = nativeUpdater
    if (failure) return Promise.reject(new Error(failure))
    if (!available) return Promise.resolve(null)
    return Promise.resolve({
      version: available,
      currentVersion: '1.2.3',
      downloadAndInstall(onEvent: (event: object) => void) {
        onEvent({ event: 'Started', data: { contentLength: 100 } })
        onEvent({ event: 'Progress', data: { chunkLength: 100 } })
        onEvent({ event: 'Finished' })
        nativeUpdater.installed = true
        return Promise.resolve()
      },
    })
  },
}

export const processModule = {
  relaunch() {
    nativeUpdater.restarted = true
    return Promise.resolve()
  },
}

/** Items aren't forgotten, because a menu lasts as long as the module that made it. */
export function resetNative() {
  nativeMenu.changes.length = 0
  nativeMenu.popups.length = 0
  Object.assign(nativeUpdater, {
    available: null,
    failure: null,
    installed: false,
    restarted: false,
  })
}
