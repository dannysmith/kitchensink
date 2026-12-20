import { useEffect } from 'react'

import { events } from '@/lib/bindings'
import { toast } from '@/lib/toast'

/** Shows the toasts that Rust asks for. */
export function useRustToasts() {
  useEffect(() => {
    const listening = events.showToast.listen(({ payload }) => {
      const { kind, message, description } = payload
      toast[kind](message, { description })
    })
    return () => void listening.then(stop => stop())
  }, [])
}
