import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { toast } from '@/lib/toast'
import { renderWithProviders } from '@/test/render'

import { ExampleForm } from './ExampleForm'

it('says what needs putting right, and takes the user there', async () => {
  const toastSpy = vi.spyOn(toast, 'success')
  renderWithProviders(<ExampleForm />)
  const name = screen.getByRole('textbox', { name: /Name/ })
  const title = screen.getByRole('textbox', { name: 'Title' })
  expect(screen.queryByText('A sink needs a name')).toBeNull()

  await userEvent.click(screen.getByRole('button', { name: 'Check the form' }))
  expect(name).toHaveAccessibleDescription('A sink needs a name')
  expect(name).toHaveFocus()

  await userEvent.type(name, 'Kitchen')
  await userEvent.click(screen.getByRole('button', { name: 'Check the form' }))
  expect(title).toHaveFocus()

  await userEvent.clear(title)
  await userEvent.type(title, 'Short{Enter}')
  expect(toastSpy).toHaveBeenCalledWith('That all looks right')
})
