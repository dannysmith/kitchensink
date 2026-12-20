import { useEffect, useRef } from 'react'
import type { PanelImperativeHandle, PanelProps } from 'react-resizable-panels'

import { type Side, useUiStore } from '@/stores/uiStore'

/**
 * Makes a `ResizablePanel` a sidebar that can be hidden. Give it `panel`, and give the
 * handle beside it `handle`.
 *
 * It's never unmounted, so it keeps its width, its scroll position and whatever's in it.
 * Hiding it in the store collapses it, and dragging it shut hides it in the store.
 */
export function useSidebarPanel(side: Side) {
  const panelRef = useRef<PanelImperativeHandle | null>(null)
  const showing = useUiStore(state => state.sidebars[side])

  useEffect(() => {
    // The panels' sizes are kept when the app quits, so it may have started shut
    const { showSidebar } = useUiStore.getState()
    showSidebar(side, !panelRef.current?.isCollapsed())

    return useUiStore.subscribe((state, before) => {
      if (state.sidebars[side] === before.sidebars[side]) return
      if (state.sidebars[side]) panelRef.current?.expand()
      else panelRef.current?.collapse()
    })
  }, [side])

  const panel = {
    panelRef,
    collapsible: true,
    collapsedSize: 0,
    // Its width stays as it is when the window's resized, and the main area changes.
    // As a share of the window, a smaller window would squeeze it shut
    groupResizeBehavior: 'preserve-pixel-size',
    // Its controls could still take focus at no width
    inert: !showing,
    onResize({ asPercentage }) {
      const { sidebars, showSidebar } = useUiStore.getState()
      const open = asPercentage > 0
      if (sidebars[side] !== open) showSidebar(side, open)
    },
  } satisfies Partial<PanelProps>

  // Otherwise it's a line down the edge of the window
  return { panel, handle: { className: showing ? '' : 'hidden' } }
}
