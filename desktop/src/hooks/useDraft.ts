import { useEffect, useEffectEvent, useState } from 'react'

import { beforeQuit } from '@/lib/before-quit'

/**
 * Holds a value while it's being typed, so that it's saved once and not on every key.
 * Call `save` when the user's finished with it. It's also saved if what's using it goes,
 * as when a dialog closes, or if the app quits.
 */
export function useDraft<T>(saved: T, onSave: (value: T) => Promise<void>) {
  const [typed, setTyped] = useState<{ value: T } | null>(null)
  const draft = typed ? typed.value : saved

  async function save(value = draft) {
    setTyped(null)
    if (value !== saved) await onSave(value)
  }

  const saveBeforeGoing = useEffectEvent(() => save())
  useEffect(() => {
    const stopWaiting = beforeQuit(() => saveBeforeGoing())
    return () => {
      stopWaiting()
      void saveBeforeGoing()
    }
  }, [])

  return { draft, setDraft: (value: T) => setTyped({ value }), save }
}
