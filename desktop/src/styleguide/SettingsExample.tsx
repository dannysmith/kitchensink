import { SettingGroup, SettingRow } from '@/components/form/Settings'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'

const THEMES = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

function Example() {
  return (
    <div className="space-y-6">
      <SettingGroup title="Appearance">
        <SettingRow label="Theme" opens>
          <Select items={THEMES} defaultValue="system">
            <SelectTrigger size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {THEMES.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow
          label="Show the plughole"
          help="It's hidden by default, because most people would rather not see it"
        >
          <Switch defaultChecked />
        </SettingRow>
      </SettingGroup>
      <SettingGroup title="Water">
        <SettingRow label="Temperature" error="That would scald you">
          <Input defaultValue="90°" className="w-24" />
        </SettingRow>
        <SettingRow label="Drain" help="Not while the tap's running" disabled>
          <Switch />
        </SettingRow>
        <SettingRow label="Start again">
          <Button size="sm" variant="destructive">
            Empty the sink…
          </Button>
        </SettingRow>
      </SettingGroup>
    </div>
  )
}

/** Settings in a dialog's width and in a sidebar's. */
export function SettingsExample() {
  return (
    <div className="flex items-start gap-12">
      <div className="w-64 shrink-0">
        <Example />
      </div>
      <div className="min-w-0 flex-1">
        <Example />
      </div>
    </div>
  )
}
