import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { mockCommands } from '@/lib/bindings'
import { renderWithProviders } from '@/test/render'

import { MainArea } from './MainArea'

it('shows the version Rust gives it', async () => {
  mockCommands({ getAppVersion: () => '1.2.3' })
  renderWithProviders(<MainArea />)
  expect(await screen.findByText('Version 1.2.3')).toBeInTheDocument()
})
