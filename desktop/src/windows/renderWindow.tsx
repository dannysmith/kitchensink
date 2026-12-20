import { type ErrorInfo, type ReactNode, StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'

import '@/styles/index.css'
import { ErrorBoundary } from '@/components/errors/ErrorBoundary'
import { Providers } from '@/components/Providers'
import { connectCommandRequests } from '@/lib/commands'
import { feelNative } from '@/lib/feel-native'
import { logCaught, logUncaughtErrors } from '@/lib/log-uncaught'
import { PLATFORM } from '@/lib/platform'
import { connectQueries } from '@/lib/query-client'
import { connectSettings } from '@/stores/settingsStore'

/**
 * Starts a window. Every window's entry point calls it with what the window shows.
 * `onReady` is called once that's on the page, if only as an error.
 */
export async function renderWindow(content: ReactNode, onReady = () => {}) {
  logUncaughtErrors()
  feelNative()
  document.documentElement.dataset.platform = PLATFORM
  // First, so nothing is ever drawn with the wrong ones
  await connectSettings()
  await connectQueries()
  await connectCommandRequests()

  createRoot(document.getElementById('root')!, {
    onCaughtError: logFromReact('Error in a component'),
    onUncaughtError: logFromReact('Error that no boundary caught'),
    onRecoverableError: logFromReact('Error that React recovered from'),
  }).render(
    <StrictMode>
      <ErrorBoundary>
        <Providers>{content}</Providers>
      </ErrorBoundary>
      <Ready onReady={onReady} />
    </StrictMode>
  )
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady])
  return null
}

/** React gives errors in components to these, and not to the window. */
function logFromReact(summary: string) {
  return (error: unknown, { componentStack }: ErrorInfo) => {
    logCaught(summary, error, `\nIn:${componentStack ?? ' unknown'}`)
  }
}
