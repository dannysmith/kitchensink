import { useDefaultLayout } from 'react-resizable-panels'

import { CrashOn } from '@/components/debug/CrashOn'
import { ErrorBoundary } from '@/components/errors/ErrorBoundary'
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable'
import { Toaster } from '@/components/ui/sonner'
import { useRustToasts } from '@/hooks/useRustToasts'
import { useSettingsProblem } from '@/hooks/useSettingsProblem'
import { useSidebarPanel } from '@/hooks/useSidebarPanel'

import { Commands } from './Commands'
import { Dialogs } from './Dialogs'
import { LeftSidebar } from './LeftSidebar'
import { MainArea } from './MainArea'
import { RightSidebar } from './RightSidebar'
import { TitleBar } from './title-bar/TitleBar'

/** The window: three panes whose widths are remembered between launches. */
export function Layout() {
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({
    id: 'main-window',
    storage: localStorage,
  })

  const left = useSidebarPanel('left')
  const right = useSidebarPanel('right')

  useRustToasts()
  useSettingsProblem()

  // Sizes are percentages unless they say px
  return (
    <div className="flex h-full flex-col">
      {import.meta.env.DEV && <CrashOn event="debug:crash-window" />}
      <Toaster />
      <Commands />
      <Dialogs />
      <TitleBar />
      <ResizablePanelGroup
        className="bg-background"
        defaultLayout={defaultLayout}
        onLayoutChanged={onLayoutChanged}
      >
        <ResizablePanel
          id="left-sidebar"
          defaultSize="240px"
          minSize="200px"
          maxSize="35"
          {...left.panel}
        >
          <ErrorBoundary>
            <LeftSidebar />
          </ErrorBoundary>
        </ResizablePanel>
        <ResizableHandle {...left.handle} />
        <ResizablePanel id="main-area" minSize="30">
          <ErrorBoundary>
            <MainArea />
          </ErrorBoundary>
        </ResizablePanel>
        <ResizableHandle {...right.handle} />
        <ResizablePanel
          id="right-sidebar"
          defaultSize="300px"
          minSize="200px"
          maxSize="40"
          {...right.panel}
        >
          <ErrorBoundary>
            <RightSidebar />
          </ErrorBoundary>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
