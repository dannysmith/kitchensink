import { QueryClient } from '@tanstack/react-query'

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
})
