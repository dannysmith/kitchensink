import { render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { pageApi } from './page'

// What jsdom doesn't have
beforeAll(() => {
  Object.defineProperty(document, 'fonts', {
    value: { ready: Promise.resolve() },
  })
  document.getAnimations = () => []
  Element.prototype.scrollIntoView = () => {}
})

afterEach(() => {
  document.body.innerHTML = ''
})

const MOUSE = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']

function record(el: Element, types: string[]) {
  const seen: string[] = []
  for (const type of types) el.addEventListener(type, () => seen.push(type))
  return seen
}

describe('click', () => {
  it('sends what a real click does, and moves focus', async () => {
    document.body.innerHTML = '<button id="save">Save</button>'
    const button = document.querySelector('button')!
    const seen = record(button, MOUSE)

    expect(await pageApi.click({ selector: '#save' })).toBe('button "Save"')
    expect(seen).toEqual(MOUSE)
    expect(button).toHaveFocus()
  })

  it('leaves out the mouse events if pointerdown is cancelled', async () => {
    document.body.innerHTML = '<button>Menu</button>'
    const button = document.querySelector('button')!
    const seen = record(button, MOUSE)
    button.addEventListener('pointerdown', event => event.preventDefault())

    await pageApi.click({ selector: 'button' })
    expect(seen).toEqual(['pointerdown', 'pointerup', 'click'])
  })

  it.each([
    [{ selector: '#missing' }, 'Nothing matches "#missing"'],
    [{ ref: 99 }, "@99 isn't on the page now"],
  ])('says when %j is nowhere', async (target, message) => {
    await expect(pageApi.click(target)).rejects.toThrow(message)
  })
})

describe('fill', () => {
  it('changes a field React controls', async () => {
    function Field() {
      const [value, setValue] = useState('')
      return (
        <label>
          Title {value.length}
          <input value={value} onChange={e => setValue(e.target.value)} />
        </label>
      )
    }
    render(<Field />)

    await pageApi.fill({ selector: 'input' }, 'Hello')
    expect(screen.getByRole('textbox')).toHaveValue('Hello')
    expect(screen.getByText('Title 5')).toBeInTheDocument()
  })

  it("won't fill something that isn't a field", async () => {
    document.body.innerHTML = '<button>Save</button>'
    await expect(pageApi.fill({ selector: 'button' }, 'x')).rejects.toThrow(
      'button "Save" isn\'t a text field'
    )
  })
})

it('sends keys to what has focus, and says if anything handled them', async () => {
  document.body.innerHTML = '<input aria-label="Search">'
  const input = document.querySelector('input')!
  input.focus()
  input.addEventListener('keydown', event => {
    if (event.key === 'k' && event.metaKey) event.preventDefault()
  })

  expect(await pageApi.key('cmd+k')).toEqual({
    target: 'textbox "Search"',
    handled: true,
  })
  expect(await pageApi.key('cmd+j')).toMatchObject({ handled: false })
})
