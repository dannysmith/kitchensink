import type { ReactNode } from 'react'
import { ErrorBoundary as Boundary } from 'react-error-boundary'

import { queryClient } from '@/lib/query-client'

import { ErrorScreen } from './ErrorScreen'

/**
 * Keeps an error in one part of the window from taking down the rest. It shows the
 * error screen in that part's place. The error is logged by `renderWindow`.
 */
export function ErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <Boundary FallbackComponent={ErrorScreen} onReset={forgetFailedQueries}>
      {children}
    </Boundary>
  )
}

/** Has Try again read failed queries again. Otherwise they'd throw the same error without asking Rust. */
function forgetFailedQueries() {
  void queryClient.resetQueries({
    predicate: query => query.state.status === 'error',
  })
}
