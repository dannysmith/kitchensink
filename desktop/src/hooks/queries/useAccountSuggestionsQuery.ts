import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { commands } from '@/lib/bindings'
import { queryKeys } from '@/lib/query-keys'

/** How long typing pauses before suggestions are asked for, in milliseconds */
const PAUSE = 200

/**
 * Accounts to suggest for a handle as it's typed. They're asked for each time typing
 * pauses, and the last ones stay until the next arrive, so the list doesn't flicker.
 */
export function useAccountSuggestionsQuery(typed: string) {
  const [paused, setPaused] = useState(typed)
  useEffect(() => {
    const timer = setTimeout(() => setPaused(typed), PAUSE)
    return () => clearTimeout(timer)
  }, [typed])

  return useQuery({
    queryKey: [...queryKeys.accountSuggestions, paused],
    queryFn: () => commands.suggestAccounts(paused),
    enabled: paused.trim() !== '',
    placeholderData: keepPreviousData,
  })
}
