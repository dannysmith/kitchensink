import { type HotkeyChord, useHotkeyRecorder } from '@tanstack/react-hotkeys'
import { useState } from 'react'

import { Shortcut } from '@/components/controls/Shortcut'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useDefaultQuickPaneShortcutQuery } from '@/hooks/queries/useDefaultQuickPaneShortcutQuery'
import type { QuickPaneSettings } from '@/lib/bindings'
import { useSettingsStore } from '@/stores/settingsStore'

import { SettingGroup, SettingRow } from './SettingRow'

export function QuickPanePane() {
  const settings = useSettingsStore(state => state.settings.quickPane)
  const { data: fallback } = useDefaultQuickPaneShortcutQuery()

  const change = (changes: Partial<QuickPaneSettings>) =>
    useSettingsStore.getState().changeGroup('quickPane', changes)

  const [refused, setRefused] = useState<string | null>(null)
  const recorder = useHotkeyRecorder({
    // A shortcut that works in every app needs more than one key
    validate: (_, { parsedChord }) =>
      parsedChord.modifiers.length > 0 || 'It needs ⌘, ⌥, ⌃ or ⇧ as well',
    // And it would take one the app has away from it
    detectConflicts: true,
    onReject: ({ reason, message }) =>
      setRefused(
        reason === 'conflict'
          ? 'The app uses that one already'
          : (message ?? "That one can't be used")
      ),
    onRecord: shortcut => {
      setRefused(null)
      void change({ shortcut })
    },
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
      <SettingRow
        label="Shortcut"
        disabled={!settings.enabled}
        error={recorder.isRecording && refused}
      >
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
            onClick={() => {
              setRefused(null)
              if (recorder.isRecording) recorder.cancelRecording()
              else recorder.startRecording()
            }}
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
