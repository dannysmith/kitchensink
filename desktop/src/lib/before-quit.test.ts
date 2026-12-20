import { beforeEach, expect, it, vi } from 'vitest'

import { beforeQuit, connectQuit } from './before-quit'
import { events, mockCommands } from './bindings'
import { toast } from './toast'

const answerQuit = vi.fn<(args: { quit: boolean }) => void>()

beforeEach(async () => {
  answerQuit.mockReset()
  mockCommands({ answerQuit })
  await connectQuit()
})

/** Quits, and gives whatever was registered time to finish. */
async function askToQuit() {
  await events.quitRequested.emit()
  await new Promise(resolve => setTimeout(resolve))
}

it('quits only once everything has finished', async () => {
  const saving = Promise.withResolvers<void>()
  const stopWaiting = beforeQuit(() => saving.promise)

  await askToQuit()
  expect(answerQuit).not.toHaveBeenCalled()

  saving.resolve()
  await vi.waitFor(() =>
    expect(answerQuit).toHaveBeenCalledExactlyOnceWith({ quit: true })
  )
  stopWaiting()
})

it("stays open if something can't finish, and offers to quit anyway", async () => {
  const toastSpy = vi.spyOn(toast, 'error')
  const stopWaiting = beforeQuit(() =>
    Promise.reject(new Error('The disk is full'))
  )

  await askToQuit()
  expect(answerQuit).toHaveBeenCalledExactlyOnceWith({ quit: false })
  expect(toastSpy).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({
      description: 'The disk is full',
      action: expect.objectContaining({ label: 'Quit anyway' }) as unknown,
    })
  )
  stopWaiting()
})

it("doesn't wait for something that's been taken off", async () => {
  const finish = vi.fn(() => Promise.resolve())
  beforeQuit(finish)()

  await askToQuit()
  expect(finish).not.toHaveBeenCalled()
  expect(answerQuit).toHaveBeenCalledExactlyOnceWith({ quit: true })
})
