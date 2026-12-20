import { create } from 'zustand'

export type Side = 'left' | 'right'

/** The window's own dialogs. There's only ever one open */
type Dialog = 'palette' | 'settings' | 'shortcuts'

interface UiState {
  /** Which sidebars are showing */
  sidebars: Record<Side, boolean>
  dialog: Dialog | null
}

interface UiActions {
  showSidebar: (side: Side, show: boolean) => void
  toggleSidebar: (side: Side) => void
  /** Opens a dialog in place of any other, or with `null`, closes it */
  showDialog: (dialog: Dialog | null) => void
}

/** What's showing in the main window. */
export const useUiStore = create<UiState & UiActions>((set, get) => ({
  sidebars: { left: true, right: true },
  dialog: null,

  showSidebar(side, show) {
    set(state => ({ sidebars: { ...state.sidebars, [side]: show } }))
  },
  toggleSidebar(side) {
    get().showSidebar(side, !get().sidebars[side])
  },
  showDialog(dialog) {
    set({ dialog })
  },
}))
