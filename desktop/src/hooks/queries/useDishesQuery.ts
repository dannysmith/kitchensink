import { useQuery } from '@tanstack/react-query'

import { commands } from '@/lib/bindings'
import { queryKeys } from '@/lib/query-keys'

/** Every dish, the newest first. If they can't be read, the panel shows the error. */
export function useDishesQuery() {
  return useQuery({
    queryKey: queryKeys.dishes,
    queryFn: () => commands.listDishes(),
    throwOnError: true,
  })
}
