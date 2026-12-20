import { create } from 'zustand'

import { RIGHT_PANELS, type RightPanelId } from '@/config/right-panels'
import { SETTINGS_PANES, type SettingsPaneId } from '@/config/settings-panes'

export type Side = 'left' | 'right'

/** The window's own dialogs. There's only ever one open */
type Dialog = 'palette' | 'settings' | 'shortcuts' | 'update'

interface UiState {
  /** Which sidebars are showing */
  sidebars: Record<Side, boolean>
  dialog: Dialog | null
  /** Which of the right sidebar's panels is showing, or would be if it were open */
  rightPanel: RightPanelId
  /** The settings dialog's pane, which it opens at */
  settingsPane: SettingsPaneId
}

interface UiActions {
  showSidebar: (side: Side, show: boolean) => void
  toggleSidebar: (side: Side) => void
  /** Opens a dialog in place of any other, or with `null`, closes it */
  showDialog: (dialog: Dialog | null) => void
  showSettings: (pane?: SettingsPaneId) => void
  showRightPanel: (panel: RightPanelId) => void
  /** Shows a panel, or if it's already showing, hides the sidebar */
  toggleRightPanel: (panel: RightPanelId) => void
}

/** What's showing in the main window. */
export const useUiStore = create<UiState & UiActions>((set, get) => ({
  sidebars: { left: true, right: true },
  dialog: null,
  rightPanel: RIGHT_PANELS[0].id,
  settingsPane: SETTINGS_PANES[0].id,

  showSidebar(side, show) {
    set(state => ({ sidebars: { ...state.sidebars, [side]: show } }))
  },
  toggleSidebar(side) {
    get().showSidebar(side, !get().sidebars[side])
  },
  showDialog(dialog) {
    set({ dialog })
  },
  showSettings(pane = get().settingsPane) {
    set({ dialog: 'settings', settingsPane: pane })
  },
  showRightPanel(rightPanel) {
    set({ rightPanel })
    get().showSidebar('right', true)
  },
  toggleRightPanel(panel) {
    const { sidebars, rightPanel, showSidebar, showRightPanel } = get()
    if (sidebars.right && rightPanel === panel) showSidebar('right', false)
    else showRightPanel(panel)
  },
}))
