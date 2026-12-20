import { FolderPicker } from '@/components/controls/FolderPicker'
import { SettingNumber } from '@/components/settings/SettingInputs'
import { SettingGroup, SettingRow } from '@/components/settings/SettingRow'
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

const saveNothing = () => Promise.resolve()

function Appearance() {
  return (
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
  )
}

function Water() {
  return (
    <SettingGroup title="Water">
      <SettingRow label="Temperature" error="That would scald you">
        <Input defaultValue="90°" className="w-24" />
      </SettingRow>
      <SettingRow label="Plugs">
        <SettingNumber value={2} onSave={saveNothing} min={1} max={9} />
      </SettingRow>
      <SettingRow label="Cupboard">
        <FolderPicker value="/Users/me/Cupboard" onChange={() => {}} />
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
  )
}

/** Settings in a sidebar's width and in a dialog's. */
export function SettingsExample() {
  return (
    <div className="flex items-start gap-8">
      <div className="w-60 shrink-0">
        <Appearance />
      </div>
      <div className="w-60 shrink-0">
        <Water />
      </div>
      <div className="min-w-0 flex-1 space-y-6">
        <Appearance />
        <Water />
      </div>
    </div>
  )
}
