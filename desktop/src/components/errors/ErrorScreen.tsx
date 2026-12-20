import { writeText } from '@tauri-apps/plugin-clipboard-manager'
import { useState } from 'react'
import type { FallbackProps } from 'react-error-boundary'

import { Button } from '@/components/ui/button'
import { commands } from '@/lib/bindings'
import { describeError, toAppError } from '@/lib/errors'

/** What's shown in place of something that broke, from a sidebar to a whole window. */
export function ErrorScreen({ error, resetErrorBoundary }: FallbackProps) {
  const [copied, setCopied] = useState(false)

  return (
    <div
      role="alert"
      // It may be standing in for the title bar
      data-tauri-drag-region
      className="flex h-full flex-col items-center justify-center gap-4 overflow-y-auto bg-background p-4 text-center text-sm"
    >
      <div>
        <p className="font-medium">Something went wrong</p>
        <p className="[overflow-wrap:anywhere] text-muted-foreground">
          {toAppError(error).message}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" variant="outline" onClick={resetErrorBoundary}>
          Try again
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => void copyDetails(error).then(() => setCopied(true))}
        >
          {copied ? 'Copied' : 'Copy details'}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => void commands.openLogFolder()}
        >
          Open logs
        </Button>
      </div>
    </div>
  )
}

/** Copies what a bug report needs. */
async function copyDetails(error: unknown) {
  const version = await commands.getAppVersion()
  await writeText(
    `Kitchen Sink ${version}\n${navigator.userAgent}\n\n${describeError(error)}`
  )
}
