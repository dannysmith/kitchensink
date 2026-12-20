import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { renderWithProviders } from '@/test/render'
import { fakeSink } from '@/test/sink'

import { QuickPane } from './QuickPane'

it('drops in what is typed, and closes', async () => {
  const hideQuickPane = vi.fn()
  const rust = await fakeSink([], { hideQuickPane })
  renderWithProviders(<QuickPane />)
  await userEvent.type(screen.getByRole('textbox'), 'Plate{Enter}')

  await vi.waitFor(() => expect(hideQuickPane).toHaveBeenCalledOnce())
  expect(rust.calls).toContainEqual({
    command: 'addDish',
    args: { text: 'Plate' },
  })
  expect(screen.getByRole('textbox')).toHaveValue('')
})

it('closes on Escape, keeping what was typed for next time', async () => {
  const hideQuickPane = vi.fn()
  await fakeSink([], { hideQuickPane })
  renderWithProviders(<QuickPane />)
  await userEvent.type(screen.getByRole('textbox'), 'Pla{Escape}')

  expect(hideQuickPane).toHaveBeenCalledOnce()
  expect(screen.getByRole('textbox')).toHaveValue('Pla')
})

it("asks the main window to open the quick pane's settings", async () => {
  const runCommandIn = vi.fn()
  await fakeSink([], { runCommandIn })
  renderWithProviders(<QuickPane />)
  await userEvent.click(
    screen.getByRole('button', { name: 'Quick Pane Settings' })
  )

  expect(runCommandIn).toHaveBeenCalledExactlyOnceWith({
    window: 'main',
    command: 'quick-pane-settings',
  })
})
