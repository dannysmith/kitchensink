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

import { LeftSidebar } from './LeftSidebar'
import { MainArea } from './MainArea'
import { RightSidebar } from './RightSidebar'
import { TitleBar } from './TitleBar'

/** The window: three panes whose widths are remembered between launches. */
export function Layout() {
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({
    id: 'main-window',
    storage: localStorage,
  })

  useRustToasts()

  // Sizes are percentages unless they say px
  return (
    <div className="flex h-full flex-col">
      {import.meta.env.DEV && <CrashOn event="debug:crash-window" />}
      <Toaster />
      <TitleBar />
      <ResizablePanelGroup
        defaultLayout={defaultLayout}
        onLayoutChanged={onLayoutChanged}
      >
        <ResizablePanel
          id="left-sidebar"
          defaultSize="20"
          minSize="200px"
          maxSize="35"
        >
          <ErrorBoundary>
            <LeftSidebar />
          </ErrorBoundary>
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel id="main-area" minSize="30">
          <ErrorBoundary>
            <MainArea />
          </ErrorBoundary>
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel
          id="right-sidebar"
          defaultSize="25"
          minSize="200px"
          maxSize="40"
        >
          <ErrorBoundary>
            <RightSidebar />
          </ErrorBoundary>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
