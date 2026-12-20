import { useQuery } from '@tanstack/react-query'

import { commands } from '@/lib/bindings'
import { queryKeys } from '@/lib/query-keys'

/** The running app's version, such as `1.2.3`. */
export function useAppVersionQuery() {
  return useQuery({
    queryKey: queryKeys.appVersion,
    queryFn: () => commands.getAppVersion(),
  })
}
