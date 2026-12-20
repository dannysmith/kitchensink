import { cn } from 'cn'

import { CommandButton } from '@/components/commands/CommandButton'
import { Badge } from '@/components/ui/badge'
import { TITLE_BAR } from '@/config/title-bar'
import { useAppVersionQuery } from '@/hooks/queries/useAppVersionQuery'
import type { AppCommandId } from '@/hooks/useAppCommands'
import { useWindowShape } from '@/hooks/useWindowShape'
import { PLATFORM } from '@/lib/platform'
import { useCommandStore } from '@/stores/commandStore'
import { useUiStore } from '@/stores/uiStore'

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
  // With nothing either side of the main area, the bar becomes part of it
  const commands = useCommandStore(state => state.commands)
  const buttons = (ids: AppCommandId[]) =>
    ids.flatMap(id => {
      const command = commands.find(command => command.id === id)
      return command ? <CommandButton key={id} command={command} /> : []
    })
  const alone = useUiStore(
    state => !state.sidebars.left && !state.sidebars.right
  )
  // Only a test build's version has more than numbers in it
  const { data: version } = useAppVersionQuery()
  const testBuild = version?.includes('-')

  return (
    <header
      data-tauri-drag-region
      data-alone={alone || undefined}
      className={cn(
        'flex h-title-bar shrink-0 items-center gap-1 border-b bg-title-bar px-2 transition-colors duration-300 data-alone:border-transparent data-alone:bg-background',
        hasTrafficLights && 'pl-traffic-lights'
      )}
    >
      {buttons(TITLE_BAR.left)}
      <div data-tauri-drag-region className="h-full flex-1" />
      {testBuild && <Badge variant="outline">Test build {version}</Badge>}
      {buttons(TITLE_BAR.right)}
      {PLATFORM === 'windows' && (
        <>
          <WindowsMenu />
          <WindowControls maximized={maximized} />
        </>
      )}
    </header>
  )
}
