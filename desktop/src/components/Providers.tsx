import { HotkeysProvider } from '@tanstack/react-hotkeys'
import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { TooltipProvider } from '@/components/ui/tooltip'
import { PLATFORM } from '@/lib/platform'
import { queryClient } from '@/lib/query-client'

/** The contexts every window's React tree needs. Tests render inside it too. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <HotkeysProvider defaultOptions={{ platform: PLATFORM }}>
        <TooltipProvider delay={600}>{children}</TooltipProvider>
      </HotkeysProvider>
    </QueryClientProvider>
  )
}
