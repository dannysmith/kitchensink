import { beforeAll, expect, it } from 'vitest'

import { feelNative } from './feel-native'

beforeAll(feelNative)

/** Whether the webview would go on to do what it does by itself. */
function allows(el: Element, event: Event) {
  document.body.append(el)
  const allowed = el.dispatchEvent(event)
  el.remove()
  return allowed
}
const rightClick = () =>
  new MouseEvent('contextmenu', { bubbles: true, cancelable: true })

it("shows the webview's own menu only over text", () => {
  expect(allows(document.createElement('div'), rightClick())).toBe(false)
  expect(allows(document.createElement('input'), rightClick())).toBe(true)
  expect(allows(document.createElement('textarea'), rightClick())).toBe(true)
})

it('keeps Escape from leaving full screen', () => {
  const key = (key: string) =>
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  expect(allows(document.createElement('div'), key('Escape'))).toBe(false)
  expect(allows(document.createElement('div'), key('Enter'))).toBe(true)
})
