import { getCurrentWindow } from '@tauri-apps/api/window'
import { openUrl } from '@tauri-apps/plugin-opener'
import {
  BookOpenIcon,
  FolderCogIcon,
  KeyboardIcon,
  LogInIcon,
  LogOutIcon,
  MaximizeIcon,
  MonitorIcon,
  MoonIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PanelTopIcon,
  PlusIcon,
  RefreshCwIcon,
  ScrollTextIcon,
  SettingsIcon,
  SunIcon,
} from 'lucide-react'

import { useAccountQuery } from '@/hooks/queries/useAccountQuery'
import { commands, type Theme } from '@/lib/bindings'
import {
  panelCommandId,
  RIGHT_PANELS,
  type RightPanelId,
} from '@/config/right-panels'
import type { CommandDefinition, CommandDefinitions } from '@/lib/commands'
import { ADD_DISH_ID } from '@/lib/dishes'
import { PLATFORM } from '@/lib/platform'
import { useSettingsStore } from '@/stores/settingsStore'
import { useUpdateStore } from '@/stores/updateStore'
import { useUiStore } from '@/stores/uiStore'

/**
 * The commands that are always there. One that can't be used yet has `enabled: false`,
 * so the menu can still show it. Anything that changes is read here with a hook, which
 * is what keeps the palette and the menu right.
 */
export function useAppCommands() {
  const sidebars = useUiStore(state => state.sidebars)
  const rightPanel = useUiStore(state => state.rightPanel)
  const theme = useSettingsStore(state => state.settings.theme)
  const account = useAccountQuery().data

  const setTheme = (theme: Theme) =>
    useSettingsStore.getState().change({ theme })

  return {
    'new-dish': {
      label: 'New Dish',
      group: 'Dish',
      icon: PlusIcon,
      shortcut: 'Mod+N',
      keywords: 'add create',
      run: () => document.getElementById(ADD_DISH_ID)?.focus(),
    },
    'sign-in': {
      label: 'Sign In…',
      group: 'Account',
      icon: LogInIcon,
      keywords: 'log in account atproto bluesky',
      enabled: account === null,
      run: () => useUiStore.getState().showSettings('account'),
    },
    'sign-out': {
      label: 'Sign Out',
      group: 'Account',
      icon: LogOutIcon,
      keywords: 'log out account',
      enabled: Boolean(account),
      run: async () => {
        await commands.signOut()
      },
    },
    'command-palette': {
      label: 'Command Palette',
      group: 'View',
      shortcut: 'Mod+K',
      inPalette: false,
      run: () => {
        const { dialog, showDialog } = useUiStore.getState()
        showDialog(dialog === 'palette' ? null : 'palette')
      },
    },
    'toggle-left-sidebar': {
      label: sidebars.left ? 'Hide Left Sidebar' : 'Show Left Sidebar',
      group: 'View',
      icon: PanelLeftIcon,
      shortcut: 'Mod+1',
      keywords: 'toggle panel',
      run: () => useUiStore.getState().toggleSidebar('left'),
    },
    'toggle-right-sidebar': {
      label: sidebars.right ? 'Hide Right Sidebar' : 'Show Right Sidebar',
      group: 'View',
      icon: PanelRightIcon,
      keywords: 'toggle panel',
      run: () => useUiStore.getState().toggleSidebar('right'),
    },
    ...panelCommands(sidebars.right ? rightPanel : null),
    'toggle-full-screen': {
      label: 'Toggle Full Screen',
      group: 'View',
      icon: MaximizeIcon,
      // macOS has its own, in its own menu item
      ...(PLATFORM !== 'mac' && { shortcut: 'F11' }),
      run: async () => {
        const appWindow = getCurrentWindow()
        await appWindow.setFullscreen(!(await appWindow.isFullscreen()))
      },
    },
    'theme-system': {
      label: 'System Theme',
      group: 'Theme',
      icon: MonitorIcon,
      keywords: 'appearance mode automatic',
      checked: theme === 'system',
      run: () => setTheme('system'),
    },
    'theme-light': {
      label: 'Light Theme',
      group: 'Theme',
      icon: SunIcon,
      keywords: 'appearance mode',
      checked: theme === 'light',
      run: () => setTheme('light'),
    },
    'theme-dark': {
      label: 'Dark Theme',
      group: 'Theme',
      icon: MoonIcon,
      keywords: 'appearance mode',
      checked: theme === 'dark',
      run: () => setTheme('dark'),
    },
    'open-website': {
      label: 'Kitchen Sink Help',
      group: 'Help',
      icon: BookOpenIcon,
      keywords: 'website docs documentation guide',
      run: () => openUrl('https://kitchensink.danny.is'),
    },
    'keyboard-shortcuts': {
      label: 'Keyboard Shortcuts',
      group: 'Help',
      icon: KeyboardIcon,
      shortcut: 'Mod+/',
      keywords: 'keys hotkeys',
      run: () => useUiStore.getState().showDialog('shortcuts'),
    },
    settings: {
      label: 'Settings…',
      group: 'View',
      icon: SettingsIcon,
      shortcut: 'Mod+,',
      keywords: 'preferences options',
      run: () => useUiStore.getState().showSettings(),
    },
    'open-quick-pane': {
      label: 'Open Quick Pane',
      group: 'View',
      icon: PanelTopIcon,
      keywords: 'add drop capture',
      run: async () => {
        await commands.showQuickPane()
      },
    },
    'quick-pane-settings': {
      label: 'Quick Pane Settings…',
      group: 'View',
      icon: PanelTopIcon,
      keywords: 'shortcut',
      run: () => useUiStore.getState().showSettings('quick-pane'),
    },
    'check-for-updates': {
      label: 'Check for Updates…',
      group: 'Help',
      icon: RefreshCwIcon,
      keywords: 'upgrade new version',
      run: () => useUpdateStore.getState().check(true),
    },
    'open-settings-folder': {
      label: 'Open Settings Folder',
      group: 'Help',
      icon: FolderCogIcon,
      keywords: 'preferences file',
      run: async () => {
        await commands.openSettingsFolder()
      },
    },
    'open-log-folder': {
      label: 'Open Log Folder',
      group: 'Help',
      icon: ScrollTextIcon,
      keywords: 'logs errors debug',
      run: async () => {
        await commands.openLogFolder()
      },
    },
    // Only in the menus on Windows and Linux. macOS has its own
    quit: {
      label: 'Quit',
      group: 'View',
      inPalette: false,
      ...(PLATFORM !== 'mac' && { shortcut: 'Mod+Q' }),
      run: async () => {
        await commands.quit()
      },
    },
  } satisfies CommandDefinitions
}

/** A command for each of the right sidebar's panels. */
function panelCommands(showing: RightPanelId | null) {
  const commands = RIGHT_PANELS.map(({ id, label, icon, shortcut }) => [
    panelCommandId(id),
    {
      label: `${id === showing ? 'Hide' : 'Show'} ${label} Panel`,
      group: 'View',
      icon,
      shortcut,
      keywords: 'toggle sidebar',
      run: () => useUiStore.getState().toggleRightPanel(id),
    } satisfies CommandDefinition,
  ])
  return Object.fromEntries(commands) as Record<
    ReturnType<typeof panelCommandId>,
    CommandDefinition
  >
}

export type AppCommandId = keyof ReturnType<typeof useAppCommands>
