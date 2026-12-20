import { getCurrentWindow } from '@tauri-apps/api/window'
import { useEffect, useState } from 'react'

import { PLATFORM } from '@/lib/platform'

/** Whether this window is full screen, and whether it's maximised. */
export function useWindowShape() {
  const [fullScreen, setFullScreen] = useState(false)
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    const appWindow = getCurrentWindow()
    const look = async () => {
      const [fullScreen, maximized] = await Promise.all([
        appWindow.isFullscreen(),
        // Only Windows' controls show it
        PLATFORM === 'windows' && appWindow.isMaximized(),
      ])
      setFullScreen(fullScreen)
      setMaximized(maximized)
    }
    void look()
    const listening = appWindow.onResized(() => void look())
    return () => void listening.then(stop => stop())
  }, [])

  return { fullScreen, maximized }
}
