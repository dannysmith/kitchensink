import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { Toaster } from '@/components/ui/sonner'
import { events } from '@/lib/bindings'
import { renderWithProviders } from '@/test/render'

import { useRustToasts } from './useRustToasts'

function Window() {
  useRustToasts()
  return <Toaster />
}

it('shows a toast when Rust asks for one', async () => {
  renderWithProviders(<Window />)
  await events.showToast.emit({
    kind: 'warning',
    message: 'The tap is dripping',
    description: 'It might need a new washer',
  })
  expect(await screen.findByText('The tap is dripping')).toBeInTheDocument()
  expect(screen.getByText('It might need a new washer')).toBeInTheDocument()
})
