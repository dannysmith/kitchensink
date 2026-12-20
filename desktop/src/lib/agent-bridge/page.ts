import { findCommand, useCommandStore } from '@/stores/commandStore'
import { PLATFORM } from '@/lib/platform'
import { useSettingsStore } from '@/stores/settingsStore'

import type { Theme } from '../bindings'
import { runCommand } from '../commands'
import { queryClient } from '../query-client'
import { nextFrame, sleep } from './frames'
import { keyEventInit } from './keys'
import { buildUiTree, findByText, labelOf, roleOf } from './ui-tree'

/** An element: a number from the last `tree`, its label, or a CSS selector. */
export type Target = { ref: number } | { text: string } | { selector: string }

const DIALOGS = ':is([role=dialog], [role=alertdialog]):not([data-closed])'

/** What `tree` numbered, until it's called again. */
const refs = new Map<number, Element>()

/**
 * What agents can do to any page, which is every command in
 * `scripts/app/commands/general.ts`. Nothing in here knows about this app.
 */
export const pageApi = {
  /**
   * Waits until nothing is loading, then skips to the end of every animation. They
   * don't run in a hidden window, and a screenshot wants the end anyway.
   */
  async idle() {
    await waitUntil(
      () => queryClient.isFetching() === 0 && queryClient.isMutating() === 0,
      5000
    )
    await document.fonts.ready
    // A hidden window has to be made to start the transitions that are due
    void document.documentElement.getBoundingClientRect()
    for (const animation of document.getAnimations()) {
      // A spinner has no end to skip to
      if (animation.effect?.getComputedTiming().iterations !== Infinity) {
        animation.finish()
      }
    }
    await nextFrame()
    await nextFrame()
  },

  /** Holds the page still for screenshots: no transitions, and no blinking caret. */
  holdStill(on: boolean) {
    document.getElementById('agent-bridge-still')?.remove()
    if (!on) return
    const style = document.createElement('style')
    style.id = 'agent-bridge-still'
    style.textContent =
      '*, *::before, *::after { transition: none !important; caret-color: transparent !important; }' +
      // What shows through the window isn't in the picture, so it'd have holes in it
      'body { background: var(--background) !important; }'
    document.head.append(style)
  },

  /** Waits for the window's theme to reach the page, which takes a moment. */
  async waitForTheme(theme: string) {
    await waitUntil(() => pageTheme() === theme, 5000)
    await pageApi.idle()
  },

  /** Changes the theme setting, as the user would. */
  async setTheme(theme: Theme) {
    await useSettingsStore.getState().change({ theme })
  },

  /** Every command, a line for each. */
  listCommands() {
    return useCommandStore
      .getState()
      .commands.map(({ id, label, shortcut, enabled, checked }) =>
        [
          id.padEnd(24),
          label,
          shortcut && `(${shortcut})`,
          checked && '[on]',
          enabled === false && "[can't be run now]",
        ]
          .filter(Boolean)
          .join(' ')
      )
      .join('\n')
  },

  /** Runs a command, as choosing it in the palette would. */
  async runCommand(id: string) {
    const command = findCommand(id)
    if (!command) throw new Error(`There's no command called "${id}"`)
    if (command.enabled === false) {
      throw new Error(`"${command.label}" can't be run now`)
    }
    await runCommand(command)
    await pageApi.idle()
    return command.label
  },

  /** What can be said about any page. */
  describePage() {
    const focused = document.activeElement
    return {
      page: location.pathname + location.search,
      viewport: `${innerWidth}x${innerHeight}`,
      theme: pageTheme(),
      themeSetting: useSettingsStore.getState().settings.theme,
      focused:
        focused && focused !== document.body ? describe(focused) : 'nothing',
      dialogs: [...document.querySelectorAll(DIALOGS)].map(labelOf),
    }
  },

  /** An outline of what's showing. See `ui-tree.ts`. */
  async tree() {
    await pageApi.idle()
    return buildUiTree(document.body, refs)
  },

  /** Waits until the outline has `text` in it, or with `gone`, until it hasn't. */
  async waitForText(text: string, gone: boolean, timeoutMs: number) {
    const wanted = text.toLowerCase()
    const found = await waitUntil(async () => {
      const outline = await pageApi.tree()
      return outline.toLowerCase().includes(wanted) !== gone
    }, timeoutMs)
    if (!found) {
      throw new Error(
        `"${text}" ${gone ? 'was still there' : "hadn't appeared"} after ${timeoutMs}ms`
      )
    }
  },

  /** Clicks, with every event a real click sends. */
  async click(target: Target) {
    await pageApi.idle()
    const el = resolve(target)
    const description = describe(el)
    el.scrollIntoView({ block: 'center', inline: 'center' })
    const { left, top, width, height } = el.getBoundingClientRect()
    const mouse: MouseEventInit = {
      bubbles: true,
      cancelable: true,
      composed: true,
      clientX: left + width / 2,
      clientY: top + height / 2,
    }
    const pointer: PointerEventInit = {
      ...mouse,
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
    }

    el.dispatchEvent(new PointerEvent('pointerover', pointer))
    el.dispatchEvent(new MouseEvent('mouseover', mouse))
    // Cancelling pointerdown stops the mouse events after it, as it does for real
    const pressed = el.dispatchEvent(
      new PointerEvent('pointerdown', { ...pointer, buttons: 1 })
    )
    if (pressed) {
      const focus = el.dispatchEvent(
        new MouseEvent('mousedown', { ...mouse, buttons: 1 })
      )
      if (focus && el instanceof HTMLElement) el.focus({ preventScroll: true })
    }
    el.dispatchEvent(new PointerEvent('pointerup', pointer))
    if (pressed) el.dispatchEvent(new MouseEvent('mouseup', mouse))
    el.dispatchEvent(new MouseEvent('click', mouse))
    await pageApi.idle()
    return description
  },

  /** Replaces what's in a field. */
  async fill(target: Target, value: string) {
    await pageApi.idle()
    const el = resolve(target)
    if (!(
      el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
    )) {
      throw new Error(`${describe(el)} isn't a text field`)
    }
    el.focus({ preventScroll: true })
    // React watches the setter on the element, so it only notices a change made
    // through the one on its prototype
    const prototype = Object.getPrototypeOf(el) as typeof el
    Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
    await pageApi.idle()
    return describe(el)
  },

  /** Types at the caret, in whatever has focus. */
  async type(text: string) {
    const el = document.activeElement
    // It goes through the browser's own editing, so React sees ordinary input
    if (!el || !document.execCommand('insertText', false, text)) {
      throw new Error('Nothing you can type in has focus. Click a field first')
    }
    await pageApi.idle()
    return describe(el)
  },

  /** Sends a key combo, such as `mod+shift+p`, to whatever has focus. */
  async key(combo: string) {
    const init = keyEventInit(combo, PLATFORM === 'mac')
    const el = document.activeElement ?? document.body
    const handled = !el.dispatchEvent(new KeyboardEvent('keydown', init))
    // Only a real Enter submits a form by itself
    if (init.key === 'Enter' && !handled && el instanceof HTMLInputElement) {
      el.form?.requestSubmit()
    }
    el.dispatchEvent(new KeyboardEvent('keyup', init))
    await pageApi.idle()
    return { target: describe(el), handled }
  },
}

const pageTheme = () =>
  matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'

async function waitUntil(
  check: () => boolean | Promise<boolean>,
  timeoutMs: number
) {
  const deadline = Date.now() + timeoutMs
  while (!(await check())) {
    if (Date.now() > deadline) return false
    await sleep(50)
  }
  return true
}

function resolve(target: Target): Element {
  if ('ref' in target) {
    const el = refs.get(target.ref)
    if (el?.isConnected) return el
    throw new Error(`@${target.ref} isn't on the page now. Run tree again`)
  }
  const el =
    'text' in target
      ? findByText(document.body, target.text)
      : document.querySelector(target.selector)
  if (el) return el
  throw new Error(`Nothing matches ${JSON.stringify(Object.values(target)[0])}`)
}

function describe(el: Element): string {
  const role = roleOf(el)
  // Without a role, the label would be all the text inside it
  if (!role) return el.tagName.toLowerCase()
  const label = labelOf(el)
  return label ? `${role} "${label}"` : role
}
