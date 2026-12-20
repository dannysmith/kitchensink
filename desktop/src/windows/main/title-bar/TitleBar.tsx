import { cn } from 'cn'

import { CommandButton } from '@/components/commands/CommandButton'
import { TITLE_BAR } from '@/config/title-bar'
import { useWindowShape } from '@/hooks/useWindowShape'
import { PLATFORM } from '@/lib/platform'

import { WindowControls } from './WindowControls'
import { WindowsMenu } from './WindowsMenu'

/**
 * The top of the window, which it's dragged by. macOS draws its traffic lights over the
 * left end. On Windows it has a menu and the window's controls, and on Linux it's a
 * toolbar under the title bar the system draws.
 */
export function TitleBar() {
  const { fullScreen, maximized } = useWindowShape()
  const hasTrafficLights = PLATFORM === 'mac' && !fullScreen

  return (
    <header
      data-tauri-drag-region
      className={cn(
        'flex h-title-bar shrink-0 items-center gap-1 border-b bg-title-bar px-2',
        hasTrafficLights && 'pl-traffic-lights'
      )}
    >
      {TITLE_BAR.left.map(id => (
        <CommandButton key={id} id={id} />
      ))}
      <div data-tauri-drag-region className="h-full flex-1" />
      {TITLE_BAR.right.map(id => (
        <CommandButton key={id} id={id} />
      ))}
      {PLATFORM === 'windows' && (
        <>
          <WindowsMenu />
          <WindowControls maximized={maximized} />
        </>
      )}
    </header>
  )
}
