import { useEffect } from 'react'

import { toast } from '@/lib/toast'
import { useSettingsStore } from '@/stores/settingsStore'

/** Says so if the settings file couldn't be read when the app started. */
export function useSettingsProblem() {
  const problem = useSettingsStore(state => state.problem)

  useEffect(() => {
    if (!problem) return
    toast.warning("Your settings couldn't be read, so they're back to normal", {
      // Seeing it twice would look like two problems
      id: 'settings-problem',
      description: problem,
      duration: Infinity,
      closeButton: true,
    })
  }, [problem])
}
