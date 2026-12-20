import '@testing-library/jest-dom/vitest'
import { clearMocks } from '@tauri-apps/api/mocks'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

import { mockCommands } from '@/lib/bindings'
import { queryClient } from '@/lib/query-client'

// Every test starts with a fake Rust side that rejects any command the test
// hasn't stubbed with `mockCommands`, and with nothing cached
beforeEach(() => {
  mockCommands()
})

afterEach(() => {
  cleanup()
  queryClient.clear()
  clearMocks()
})
