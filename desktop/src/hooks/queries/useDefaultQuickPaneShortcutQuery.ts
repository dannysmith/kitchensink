import { useQuery } from '@tanstack/react-query'

import { commands } from '@/lib/bindings'
import { queryKeys } from '@/lib/query-keys'

/** The quick pane's shortcut when the settings don't give one. A dev build has its own. */
export function useDefaultQuickPaneShortcutQuery() {
  return useQuery({
    queryKey: queryKeys.defaultQuickPaneShortcut,
    queryFn: () => commands.defaultQuickPaneShortcut(),
  })
}
