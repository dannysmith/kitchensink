import { FolderPicker } from '@/components/controls/FolderPicker'
import {
  SettingInput,
  SettingNumber,
} from '@/components/settings/SettingInputs'
import { SettingGroup, SettingRow } from '@/components/settings/SettingRow'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { Day, Examples, Water } from '@/lib/bindings'
import { useSettingsStore } from '@/stores/settingsStore'

const WATER: { value: Water; label: string }[] = [
  { value: 'cold', label: 'Cold' },
  { value: 'warm', label: 'Warm' },
  { value: 'hot', label: 'Hot' },
]

const DAYS: { value: Day; label: string }[] = [
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
  { value: 'sunday', label: 'Sunday' },
]

/** One of each kind of setting, to copy from. They're saved, but nothing uses them. */
export function ExampleSettings() {
  const examples = useSettingsStore(state => state.settings.examples)

  const change = (changes: Partial<Examples>) => {
    const { settings, change } = useSettingsStore.getState()
    return change({ examples: { ...settings.examples, ...changes } })
  }

  return (
    <SettingGroup title="Examples">
      <SettingRow label="Rinse first" help="A switch, for on and off">
        <Switch
          checked={examples.rinseFirst}
          onCheckedChange={rinseFirst => void change({ rinseFirst })}
        />
      </SettingRow>
      <SettingRow label="Water" help="A select, for one of a list" opens>
        <Select
          items={WATER}
          value={examples.water}
          onValueChange={water => {
            if (water) void change({ water })
          }}
        >
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {WATER.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow label="Sink" help="Text, saved when you leave the field">
        <SettingInput
          value={examples.sinkName}
          onSave={sinkName => change({ sinkName })}
          className="h-8 w-44"
        />
      </SettingRow>
      <SettingRow label="Plates" help="A number, from 1 to 99">
        <SettingNumber
          value={examples.plates}
          onSave={plates => change({ plates })}
          min={1}
          max={99}
        />
      </SettingRow>
      <SettingRow label="Washing-up days" help="Any number of a few choices">
        <ToggleGroup
          aria-label="Washing-up days"
          variant="outline"
          spacing={0}
          size="sm"
          multiple
          value={examples.days}
          onValueChange={chosen => {
            // In the order of the week, and not the order they were chosen in
            const days = DAYS.map(day => day.value)
            void change({ days: days.filter(day => chosen.includes(day)) })
          }}
        >
          {DAYS.map(({ value, label }) => (
            <ToggleGroupItem key={value} value={value} aria-label={label}>
              {label[0]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </SettingRow>
      <SettingRow label="Cupboard" help="A folder on this computer">
        <FolderPicker
          value={examples.cupboard ?? null}
          onChange={cupboard => void change({ cupboard })}
        />
      </SettingRow>
    </SettingGroup>
  )
}
