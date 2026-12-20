import { expect, it, vi } from 'vitest'

import { useCommandStore } from '@/stores/commandStore'

import { events, mockCommands } from './bindings'

import {
  type Command,
  connectCommandRequests,
  matchesSearch,
  runCommand,
} from './commands'
import { toast } from './toast'

const command: Command = {
  id: 'toggle-tap',
  label: 'Turn On the Tap',
  group: 'View',
  keywords: 'water',
  run: () => {},
}

it.each([
  ['tap', true],
  ['TAP turn', true],
  ['view water', true],
  ['', true],
  ['tap plate', false],
])('searching for "%s" finds it: %s', (search, found) => {
  expect(matchesSearch(command, search)).toBe(found)
})

it.each([
  [
    'throws',
    () => {
      throw new Error('No water')
    },
  ],
  ['rejects', () => Promise.reject(new Error('No water'))],
])('tells the user if a command %s', async (_, run) => {
  const toastSpy = vi.spyOn(toast, 'error')
  await runCommand({ ...command, run })
  expect(toastSpy).toHaveBeenCalledWith(
    "“Turn On the Tap” didn't work",
    expect.objectContaining({ description: 'No water' })
  )
})

it("doesn't run a command that can't be run now", async () => {
  const run = vi.fn()
  await runCommand({ ...command, enabled: false, run })
  expect(run).not.toHaveBeenCalled()
})

it('runs a command that another window asks for', async () => {
  const run = vi.fn()
  mockCommands()
  await connectCommandRequests()
  useCommandStore
    .getState()
    .setList('test', { 'toggle-tap': { ...command, run } })

  await events.runCommand.emit('toggle-tap')
  expect(run).toHaveBeenCalledOnce()
})
