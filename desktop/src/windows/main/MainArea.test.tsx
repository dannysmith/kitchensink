import { detectPlatform } from '@tanstack/react-hotkeys'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { toast } from '@/lib/toast'
import { clickMenuItem, nativeMenu } from '@/test/native'
import { renderWithProviders } from '@/test/render'
import { fakeSink } from '@/test/sink'

import { Commands } from './Commands'
import { MainArea } from './MainArea'

const MOD = detectPlatform() === 'mac' ? 'Meta' : 'Control'
const press = (key: string) => userEvent.keyboard(`{${MOD}>}${key}{/${MOD}}`)

const showMainArea = () =>
  renderWithProviders(
    <>
      <Commands />
      <MainArea />
    </>
  )
const list = () => screen.findByRole('listbox', { name: 'Dishes' })
const texts = async () =>
  within(await list())
    .getAllByRole('option')
    .map(option => option.textContent)

it('drops in what is typed, and empties the field', async () => {
  await fakeSink(['Mug'])
  showMainArea()
  const field = screen.getByRole('textbox', { name: 'New dish' })
  await userEvent.type(field, 'Plate{Enter}')

  await vi.waitFor(async () => expect(await texts()).toEqual(['Plate', 'Mug']))
  expect(field).toHaveValue('')
})

it("keeps what is typed if it can't be added, and says why", async () => {
  await fakeSink([], {
    addDish: () =>
      // oxlint-disable-next-line typescript/prefer-promise-reject-errors
      Promise.reject({ kind: 'unexpected', message: 'The sink is blocked' }),
  })
  const toastSpy = vi.spyOn(toast, 'error')
  showMainArea()
  const field = screen.getByRole('textbox', { name: 'New dish' })
  await userEvent.type(field, 'Plate{Enter}')

  await vi.waitFor(() =>
    expect(toastSpy).toHaveBeenCalledWith(
      "Couldn't add that",
      expect.objectContaining({ description: 'The sink is blocked' })
    )
  )
  expect(field).toHaveValue('Plate')
})

it('moves through the list with the keyboard, and ticks off the selected dish', async () => {
  await fakeSink(['Mug', 'Plate', 'Bowl'])
  showMainArea()
  ;(await list()).focus()
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{End}{ArrowUp}')
  expect(screen.getByRole('option', { selected: true })).toHaveTextContent(
    'Plate'
  )

  await press('d')
  await vi.waitFor(() =>
    expect(screen.getByRole('option', { name: 'Plate' })).toHaveAttribute(
      'aria-checked',
      'true'
    )
  )
})

it('selects the next dish when the selected one is deleted', async () => {
  await fakeSink(['Mug', 'Plate', 'Bowl'])
  showMainArea()
  await userEvent.pointer({
    keys: '[MouseLeft]',
    target: await screen.findByRole('option', { name: 'Plate' }),
  })
  await press('{Backspace}')

  await vi.waitFor(async () => expect(await texts()).toEqual(['Mug', 'Bowl']))
  expect(screen.getByRole('option', { selected: true })).toHaveTextContent(
    'Bowl'
  )
})

it("doesn't delete a dish when ⌘⌫ is meant for what's being typed", async () => {
  await fakeSink(['Mug'])
  showMainArea()
  await userEvent.pointer({
    keys: '[MouseLeft]',
    target: await screen.findByRole('option', { name: 'Mug' }),
  })
  await userEvent.type(screen.getByRole('textbox'), 'Plate')
  await press('{Backspace}')

  expect(await texts()).toEqual(['Mug'])
})

it("opens a menu of a dish's commands on a right-click", async () => {
  await fakeSink(['Mug', 'Plate'])
  showMainArea()
  await userEvent.pointer({
    keys: '[MouseRight]',
    target: await screen.findByRole('option', { name: 'Plate' }),
  })
  expect(nativeMenu.popups).toEqual([['Tick Off', 'Copy Text', 'Delete']])

  clickMenuItem('Delete')
  await vi.waitFor(async () => expect(await texts()).toEqual(['Mug']))
})
