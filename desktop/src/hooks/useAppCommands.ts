import { openUrl } from '@tauri-apps/plugin-opener'
import {
  BookOpenIcon,
  KeyboardIcon,
  MonitorIcon,
  MoonIcon,
  PanelLeftIcon,
  PanelRightIcon,
  ScrollTextIcon,
  SunIcon,
} from 'lucide-react'

import { commands, type Theme } from '@/lib/bindings'
import type { CommandDefinitions } from '@/lib/commands'
import { useSettingsStore } from '@/stores/settingsStore'
import { useUiStore } from '@/stores/uiStore'

/**
 * The commands that are always there. One that can't be used yet has `enabled: false`,
 * so the menu can still show it. Anything that changes is read here with a hook, which
 * is what keeps the palette and the menu right.
 */
export function useAppCommands() {
  const sidebars = useUiStore(state => state.sidebars)
  const dialog = useUiStore(state => state.dialog)
  const theme = useSettingsStore(state => state.settings.theme)

  const setTheme = (theme: Theme) =>
    useSettingsStore.getState().change({ theme })

  return {
    'command-palette': {
      label: 'Command Palette',
      group: 'View',
      shortcut: 'Mod+K',
      inPalette: false,
      run: () =>
        useUiStore
          .getState()
          .showDialog(dialog === 'palette' ? null : 'palette'),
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
      shortcut: 'Mod+2',
      keywords: 'toggle panel',
      run: () => useUiStore.getState().toggleSidebar('right'),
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
    'open-log-folder': {
      label: 'Open Log Folder',
      group: 'Help',
      icon: ScrollTextIcon,
      keywords: 'logs errors debug',
      run: async () => {
        await commands.openLogFolder()
      },
    },
  } satisfies CommandDefinitions
}

export type AppCommandId = keyof ReturnType<typeof useAppCommands>
