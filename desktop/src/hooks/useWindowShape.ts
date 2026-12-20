import { getCurrentWindow } from '@tauri-apps/api/window'
import { useEffect, useState } from 'react'

/** Whether this window is full screen, and whether it's maximised. */
export function useWindowShape() {
  const [fullScreen, setFullScreen] = useState(false)
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    const window = getCurrentWindow()
    const look = async () => {
      setFullScreen(await window.isFullscreen())
      setMaximized(await window.isMaximized())
    }
    void look()
    const listening = window.onResized(() => void look())
    return () => void listening.then(stop => stop())
  }, [])

  return { fullScreen, maximized }
}
