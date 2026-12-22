import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'

import { events } from './bindings'
import { logCaught } from './log-uncaught'
import { queryKeys } from './query-keys'
import { toastError } from './toast'

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** What to tell the user if it fails, such as "Couldn't add that" */
      failure: string
    }
  }
}

/**
 * The window's cache of what it's read from Rust. Its defaults suit an app reading
 * from its own machine, where TanStack's suit a website reading from a server.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data is read again when something invalidates it, not because time has
      // passed or the window was focused
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      // A command that fails will fail the same way again
      retry: false,
      // Run while the machine is offline too
      networkMode: 'always',
    },
    mutations: { networkMode: 'always' },
  },
  queryCache: new QueryCache({
    onError: (error, query) =>
      logCaught(`Couldn't read ${query.queryKey.join(' ')}`, error),
  }),
  // So nothing that changes data has to say so itself when it fails
  mutationCache: new MutationCache({
    onError: (error, _input, _result, mutation) =>
      toastError(mutation.meta?.failure ?? "That didn't work", error),
  }),
})

/**
 * Reads data again when Rust says it's changed, whichever window changed it. So nothing
 * else has to invalidate a query after changing what it read.
 */
export async function connectQueries() {
  try {
    await events.dishesChanged.listen(
      () => void queryClient.invalidateQueries({ queryKey: queryKeys.dishes })
    )
    await events.accountChanged.listen(
      () => void queryClient.invalidateQueries({ queryKey: queryKeys.account })
    )
  } catch (error) {
    // It happens in a browser, where the styleguide can be open
    logCaught("Couldn't listen for changes", error)
  }
}
