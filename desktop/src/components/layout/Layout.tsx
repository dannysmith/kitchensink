import { useDefaultLayout } from 'react-resizable-panels'

import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable'

import { LeftSidebar } from './LeftSidebar'
import { MainArea } from './MainArea'
import { RightSidebar } from './RightSidebar'

/** The window: three panes whose widths are remembered between launches. */
export function Layout() {
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({
    id: 'main-window',
    storage: localStorage,
  })

  // Sizes are percentages unless they say px
  return (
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
        <LeftSidebar />
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel id="main-area" minSize="30">
        <MainArea />
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel
        id="right-sidebar"
        defaultSize="25"
        minSize="200px"
        maxSize="40"
      >
        <RightSidebar />
      </ResizablePanel>
    </ResizablePanelGroup>
  )
}
