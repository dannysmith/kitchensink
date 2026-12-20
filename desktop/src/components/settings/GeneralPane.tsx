import { SettingGroup, SettingRow } from '@/components/settings/SettingRow'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { Theme } from '@/lib/bindings'
import { useSettingsStore } from '@/stores/settingsStore'

import { ExampleSettings } from './ExampleSettings'

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

export function GeneralPane() {
  const theme = useSettingsStore(state => state.settings.theme)

  return (
    <>
      <SettingGroup title="Appearance">
        <SettingRow label="Theme">
          <ToggleGroup
            aria-label="Theme"
            variant="outline"
            spacing={0}
            size="sm"
            value={[theme]}
            onValueChange={([chosen]) => {
              // Nothing's chosen if it's the one that already was
              const theme = THEMES.find(({ value }) => value === chosen)?.value
              if (theme) void useSettingsStore.getState().change({ theme })
            }}
          >
            {THEMES.map(({ value, label }) => (
              <ToggleGroupItem key={value} value={value}>
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </SettingRow>
      </SettingGroup>
      <ExampleSettings />
    </>
  )
}
