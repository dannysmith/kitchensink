import { SettingGroup, SettingRow } from '@/components/settings/SettingRow'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import type { AppCommandId } from '@/hooks/useAppCommands'
import { runCommandById } from '@/lib/commands'
import { DEFAULT_SETTINGS } from '@/lib/default-settings'
import { useSettingsStore } from '@/stores/settingsStore'

export function AdvancedPane() {
  return (
    <>
      <SettingGroup title="Files">
        <SettingRow label="Settings" help="The file your settings are kept in">
          <OpenButton id="open-settings-folder" />
        </SettingRow>
        <SettingRow label="Logs" help="Useful for reporting a problem">
          <OpenButton id="open-log-folder" />
        </SettingRow>
      </SettingGroup>
      <SettingGroup title="Start again">
        <SettingRow
          label="Reset settings"
          help="Puts every setting back to how it was at first"
        >
          <ResetButton />
        </SettingRow>
      </SettingGroup>
    </>
  )
}

function OpenButton({ id }: { id: AppCommandId }) {
  return (
    <Button size="sm" variant="outline" onClick={() => void runCommandById(id)}>
      Open folder
    </Button>
  )
}

function ResetButton() {
  const reset = () => void useSettingsStore.getState().change(DEFAULT_SETTINGS)

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button size="sm" variant="destructive" />}>
        Reset…
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset every setting?</AlertDialogTitle>
          <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={reset}>
            Reset settings
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
