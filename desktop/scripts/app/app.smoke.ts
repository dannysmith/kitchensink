// `bun run test:app`: a few tests of the running dev app, for what only the whole app can
// show. They take a few seconds, need the app running, and are run by hand. Keep them to
// about five. Anything a component test can see belongs in one. See testing.md.
import { afterAll, beforeAll, expect, test } from 'bun:test'

import type { Theme } from '../../src/lib/bindings'
import { actOn, call, callPage, runCommand, waitForApp } from './bridge'

/** Does something in another window, then goes back to the main one. */
async function inWindow<T>(label: string, act: () => Promise<T>) {
  actOn(label)
  try {
    return await act()
  } finally {
    actOn('main')
  }
}

let themeBefore: Theme

beforeAll(async () => {
  await waitForApp(false, 10_000)
  themeBefore = (await callPage('describePage')).themeSetting
  await callPage('seed')
})

afterAll(async () => {
  await callPage('setTheme', themeBefore)
  await callPage('showSidebars', true, true)
  await callPage('seed')
})

test('has both its windows', async () => {
  const windows = await call('GET /windows')
  expect(windows.map(({ label }) => label).sort()).toEqual([
    'main',
    'quick-pane',
  ])
})

test('runs a command, and the window shows the change', async () => {
  await runCommand('toggle-left-sidebar')
  expect((await callPage('state')).sidebars).toEqual({
    left: false,
    right: true,
  })
  await runCommand('toggle-left-sidebar')
})

test('a dish dropped in the quick pane shows in the main window', async () => {
  await callPage('showQuickPane', true)
  await inWindow('quick-pane', async () => {
    await callPage('fill', { text: 'New dish' }, 'From the smoke test')
    await callPage('key', 'enter')
  })
  await callPage('waitForText', 'From the smoke test', false, 5000)
})

test('a change of theme reaches both windows', async () => {
  for (const theme of ['light', 'dark'] as const) {
    await callPage('setTheme', theme)
    await callPage('waitForTheme', theme)
    await inWindow('quick-pane', () => callPage('waitForTheme', theme))
  }
})

test('a panel that crashes leaves the rest working, and can try again', async () => {
  await runCommand('debug-crash-main')
  await callPage('waitForText', 'Something went wrong', false, 5000)
  expect((await callPage('tree')).includes('Dishes')).toBe(true)

  await callPage('click', { text: 'Try again' })
  await callPage('waitForText', 'Something went wrong', true, 5000)
})
