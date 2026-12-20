import { useEffect, useState } from 'react'

/**
 * Dev only. Throws while rendering when the window gets `event`, so whatever it's in
 * shows its error screen. Trying again clears it.
 */
export function CrashOn({ event }: { event: string }) {
  const [crashed, setCrashed] = useState(false)

  useEffect(() => {
    const crash = () => setCrashed(true)
    window.addEventListener(event, crash)
    return () => window.removeEventListener(event, crash)
  }, [event])

  if (crashed) throw new Error(`Broken on purpose, by ${event}`)
  return null
}
