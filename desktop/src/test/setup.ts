import '@testing-library/jest-dom/vitest'
import { clearMocks } from '@tauri-apps/api/mocks'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import type { StateCreator } from 'zustand'

import { mockCommands } from '@/lib/bindings'
import { queryClient } from '@/lib/query-client'

import { nativeWindow, resetNative } from './native'

// Logs go nowhere. A test can check them with `expect(logError)`
vi.mock('@tauri-apps/plugin-log', () => {
  const log = () => vi.fn(() => Promise.resolve())
  return { debug: log(), info: log(), warn: log(), error: log() }
})

// Nothing native opens. See `native.ts`
vi.mock(
  '@tauri-apps/api/menu',
  async () => (await import('./native')).menuModule
)
vi.mock('@tauri-apps/api/app', async () => (await import('./native')).appModule)
vi.mock(
  '@tauri-apps/plugin-updater',
  async () => (await import('./native')).updaterModule
)
vi.mock(
  '@tauri-apps/plugin-process',
  async () => (await import('./native')).processModule
)
vi.mock('@tauri-apps/api/window', () => ({
  getCurrentWindow: () => nativeWindow,
}))
// jsdom lays nothing out, so it can't scroll
Element.prototype.scrollIntoView = () => {}

// Every store goes back to how it started after each test
const resetStores = vi.hoisted(() => new Set<() => void>())
vi.mock('zustand', async importOriginal => {
  const zustand = await importOriginal<typeof import('zustand')>()
  return {
    ...zustand,
    create(creator: StateCreator<unknown>) {
      const store = zustand.create(creator)
      resetStores.add(() => store.setState(store.getInitialState(), true))
      return store
    },
  }
})

// Every test starts with a fake Rust side that rejects any command the test
// hasn't stubbed with `mockCommands`, and with nothing cached
beforeEach(() => {
  mockCommands()
})

afterEach(async () => {
  cleanup()
  queryClient.clear()
  resetNative()
  for (const reset of resetStores) reset()
  // Components stop listening to Rust's events a moment after they're removed, and the
  // fake has to still be there
  await new Promise(resolve => setTimeout(resolve))
  clearMocks()
})
