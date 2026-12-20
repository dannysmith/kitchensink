import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, it } from 'vitest'

import { renderWithProviders } from '@/test/render'

import { TagInput } from './TagInput'

/** A tag input that lists what's in it. */
function Harness({ initial }: { initial: string[] }) {
  const [tags, setTags] = useState(initial)
  return (
    <>
      <TagInput
        value={tags}
        onValueChange={setTags}
        suggestions={['Plates', 'Glasses', 'Pans']}
      />
      <output>{tags.join()}</output>
    </>
  )
}

function setUp(...initial: string[]) {
  renderWithProviders(<Harness initial={initial} />)
  return screen.getByRole('combobox')
}

// The suggestions hide the rest of the page from screen readers while they're open
const tags = () => screen.getByRole('status', { hidden: true }).textContent
const offered = () =>
  screen.queryAllByRole('option').map(option => option.textContent)

it.each([
  ['Enter', 'cups{Enter}', 'cups'],
  ['a comma', 'cups,', 'cups'],
  ['Enter, several times', 'cups{Enter}bowls{Enter}', 'cups,bowls'],
])('adds what was typed with %s', async (_, typed, expected) => {
  const input = setUp()
  await userEvent.type(input, typed)
  expect(tags()).toBe(expected)
  expect(input).toHaveValue('')
})

it('offers suggestions that match, and adds the one chosen', async () => {
  const input = setUp()
  await userEvent.type(input, 'p')
  expect(offered()).toEqual(['Plates', 'Pans'])
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
  expect(tags()).toBe('Pans')
})

it("uses a suggestion's spelling", async () => {
  await userEvent.type(setUp(), 'glasses{Enter}')
  expect(tags()).toBe('Glasses')
})

it("doesn't add one that's already there", async () => {
  await userEvent.type(setUp('cups'), 'Cups{Enter}')
  expect(tags()).toBe('cups')
})

it('takes one out with its own button', async () => {
  setUp('cups', 'bowls')
  await userEvent.click(screen.getByRole('button', { name: 'Remove cups' }))
  expect(tags()).toBe('bowls')
})

it('takes the last one out with Backspace', async () => {
  await userEvent.type(setUp('cups', 'bowls'), '{Backspace}')
  expect(tags()).toBe('cups')
})
