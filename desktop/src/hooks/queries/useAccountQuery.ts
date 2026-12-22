import { useQuery } from '@tanstack/react-query'

import { commands } from '@/lib/bindings'
import { queryKeys } from '@/lib/query-keys'

/** Who's signed in, or `null`. Rust says when someone signs in or out. */
export function useAccountQuery() {
  return useQuery({
    queryKey: queryKeys.account,
    queryFn: () => commands.getAccount(),
  })
}
