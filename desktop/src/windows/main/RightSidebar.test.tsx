import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'

import { useUiStore } from '@/stores/uiStore'
import { renderWithProviders } from '@/test/render'
import { fakeSink } from '@/test/sink'

import { RightSidebar } from './RightSidebar'

it('keeps what was in a panel while another one is showing', async () => {
  await fakeSink([])
  renderWithProviders(<RightSidebar />)
  await userEvent.click(screen.getByRole('tab', { name: 'Form' }))
  await userEvent.type(screen.getByRole('textbox', { name: /Name/ }), 'Sink')

  await userEvent.click(screen.getByRole('tab', { name: 'Dish' }))
  await userEvent.click(screen.getByRole('tab', { name: 'Form' }))
  expect(screen.getByRole('textbox', { name: /Name/ })).toHaveValue('Sink')
})

it("shows a panel, or hides the sidebar if it's already showing", () => {
  const { toggleRightPanel } = useUiStore.getState()

  toggleRightPanel('form')
  expect(useUiStore.getState()).toMatchObject({
    rightPanel: 'form',
    sidebars: { right: true },
  })
  toggleRightPanel('form')
  expect(useUiStore.getState().sidebars.right).toBe(false)
  toggleRightPanel('dish')
  expect(useUiStore.getState()).toMatchObject({
    rightPanel: 'dish',
    sidebars: { right: true },
  })
})
