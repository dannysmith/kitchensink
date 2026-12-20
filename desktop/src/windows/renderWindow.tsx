import { type ErrorInfo, type ReactNode, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import '@/App.css'
import { ErrorBoundary } from '@/components/errors/ErrorBoundary'
import { Providers } from '@/components/Providers'
import { logCaught, logUncaughtErrors } from '@/lib/log-uncaught'

/** Starts a window. Every window's entry point calls it with what the window shows. */
export function renderWindow(content: ReactNode) {
  logUncaughtErrors()

  createRoot(document.getElementById('root')!, {
    onCaughtError: logFromReact('Error in a component'),
    onUncaughtError: logFromReact('Error that no boundary caught'),
    onRecoverableError: logFromReact('Error that React recovered from'),
  }).render(
    <StrictMode>
      <ErrorBoundary>
        <Providers>{content}</Providers>
      </ErrorBoundary>
    </StrictMode>
  )
}

/** React gives errors in components to these, and not to the window. */
function logFromReact(summary: string) {
  return (error: unknown, { componentStack }: ErrorInfo) => {
    logCaught(summary, error, `\nIn:${componentStack ?? ' unknown'}`)
    // React would have printed it if we hadn't taken over
    // oxlint-disable-next-line no-console -- for the web inspector, in dev
    if (import.meta.env.DEV) console.error(error)
  }
}
