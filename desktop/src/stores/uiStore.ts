import { create } from 'zustand'

export type Side = 'left' | 'right'

interface UiState {
  /** Which sidebars are showing */
  sidebars: Record<Side, boolean>
}

interface UiActions {
  showSidebar: (side: Side, show: boolean) => void
  toggleSidebar: (side: Side) => void
}

/** What's showing in the main window. */
export const useUiStore = create<UiState & UiActions>((set, get) => ({
  sidebars: { left: true, right: true },

  showSidebar(side, show) {
    set(state => ({ sidebars: { ...state.sidebars, [side]: show } }))
  },
  toggleSidebar(side) {
    get().showSidebar(side, !get().sidebars[side])
  },
}))
