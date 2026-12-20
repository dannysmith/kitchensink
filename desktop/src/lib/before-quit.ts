import { commands, events } from './bindings'
import { toAppError } from './errors'
import { logCaught } from './log-uncaught'
import { toast } from './toast'

type Finish = () => Promise<void>

const unfinished = new Set<Finish>()

/**
 * Has quitting wait for something, such as a save. `finish` is called when the user
 * quits. If it rejects, the app stays open and says why. Returns a function that stops
 * the waiting.
 */
export function beforeQuit(finish: Finish) {
  unfinished.add(finish)
  return () => {
    unfinished.delete(finish)
  }
}

/** Answers when the user asks to quit. Only the main window does. */
export async function connectQuit() {
  await events.quitRequested.listen(() => void finishAndAnswer())
}

/** Waits for everything quitting would wait for. Rejects if any of it can't finish. */
export async function finishBeforeQuitting() {
  await Promise.all([...unfinished].map(finish => finish()))
}

async function finishAndAnswer() {
  try {
    await finishBeforeQuitting()
  } catch (error) {
    logCaught("Didn't quit, because something couldn't finish", error)
    await commands.answerQuit(false)
    toast.error("Something wasn't saved, so the app is still open", {
      description: toAppError(error).message,
      duration: Infinity,
      action: {
        label: 'Quit anyway',
        onClick: () => void commands.answerQuit(true),
      },
    })
    return
  }
  await commands.answerQuit(true)
}
