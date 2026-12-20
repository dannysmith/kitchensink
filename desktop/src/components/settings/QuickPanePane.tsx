import { type HotkeyChord, useHotkeyRecorder } from '@tanstack/react-hotkeys'
import { useQuery } from '@tanstack/react-query'

import { Shortcut } from '@/components/controls/Shortcut'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { commands, type QuickPaneSettings } from '@/lib/bindings'
import { queryKeys } from '@/lib/query-keys'
import { useSettingsStore } from '@/stores/settingsStore'

import { SettingGroup, SettingRow } from './SettingRow'

export function QuickPanePane() {
  const settings = useSettingsStore(state => state.settings.quickPane)
  const { data: fallback } = useQuery({
    queryKey: queryKeys.defaultQuickPaneShortcut,
    queryFn: () => commands.defaultQuickPaneShortcut(),
  })

  const change = (changes: Partial<QuickPaneSettings>) => {
    const { settings, change } = useSettingsStore.getState()
    return change({ quickPane: { ...settings.quickPane, ...changes } })
  }

  const recorder = useHotkeyRecorder({
    // A shortcut that works in every app needs more than one key
    validate: (_, { parsedChord }) =>
      parsedChord.modifiers.length > 0 || 'It needs ⌘, ⌥, ⌃ or ⇧ as well',
    onRecord: shortcut => void change({ shortcut }),
  })
  // The recorder wrote it, so it's one, but Rust only knows it's a string
  const shortcut = (settings.shortcut ?? fallback) as HotkeyChord | undefined

  return (
    <SettingGroup title="Opening it">
      <SettingRow
        label="Open with a shortcut"
        help="From any app, to drop something in the sink without switching to it"
      >
        <Switch
          checked={settings.enabled}
          onCheckedChange={enabled => void change({ enabled })}
        />
      </SettingRow>
      <SettingRow label="Shortcut" disabled={!settings.enabled}>
        <div className="flex items-center gap-2">
          {recorder.isRecording ? (
            <span className="text-muted-foreground">
              Press the keys, or Esc
            </span>
          ) : (
            shortcut && <Shortcut keys={shortcut} />
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={!settings.enabled}
            onClick={
              recorder.isRecording
                ? recorder.cancelRecording
                : recorder.startRecording
            }
          >
            {recorder.isRecording ? 'Cancel' : 'Change…'}
          </Button>
          {settings.shortcut && !recorder.isRecording && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void change({ shortcut: null })}
            >
              Reset
            </Button>
          )}
        </div>
      </SettingRow>
    </SettingGroup>
  )
}
