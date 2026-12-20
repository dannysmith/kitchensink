import '@testing-library/jest-dom/vitest'
import { clearMocks } from '@tauri-apps/api/mocks'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

import { mockCommands } from '@/lib/bindings'
import { queryClient } from '@/lib/query-client'

// Logs go nowhere. A test can check them with `expect(logError)`
vi.mock('@tauri-apps/plugin-log', () => {
  const log = () => vi.fn(() => Promise.resolve())
  return { debug: log(), info: log(), warn: log(), error: log() }
})

// Every test starts with a fake Rust side that rejects any command the test
// hasn't stubbed with `mockCommands`, and with nothing cached
beforeEach(() => {
  mockCommands()
})

afterEach(async () => {
  cleanup()
  queryClient.clear()
  // Components stop listening to Rust's events a moment after they're removed, and the
  // fake has to still be there
  await new Promise(resolve => setTimeout(resolve))
  clearMocks()
})
