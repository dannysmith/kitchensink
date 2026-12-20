import { InboxIcon } from 'lucide-react'
import { useEffect } from 'react'

import { ErrorScreen } from '@/components/errors/ErrorScreen'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Toaster } from '@/components/ui/sonner'
import { toast } from '@/lib/toast'

import type { SectionProps } from './sections'

const FOR_EVER = { duration: Infinity }

function showToasts() {
  toast('The tap is on', FOR_EVER)
  toast.success('Washed up', FOR_EVER)
  toast.info('The water is getting cold', FOR_EVER)
  toast.warning('Nearly out of soap', {
    ...FOR_EVER,
    action: { label: 'Buy some', onClick: () => {} },
  })
  toast.error("Couldn't drain the sink", {
    ...FOR_EVER,
    description: 'Something is stuck in the plughole',
  })
}

/** What's shown when there's something to say, or nothing to show. */
export function Feedback({ alone }: SectionProps) {
  useEffect(() => {
    if (alone) showToasts()
    return () => void toast.dismiss()
  }, [alone])

  return (
    <div className="grid w-2/3 gap-6">
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <InboxIcon />
          </EmptyMedia>
          <EmptyTitle>Nothing in the sink</EmptyTitle>
          <EmptyDescription>Drop something in to see it here.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button size="sm" variant="outline" onClick={showToasts}>
            Show every toast
          </Button>
        </EmptyContent>
      </Empty>
      <div className="h-48 rounded-lg border">
        <ErrorScreen
          error={new Error('The plate broke')}
          resetErrorBoundary={() => {}}
        />
      </div>
      <Toaster expand visibleToasts={5} />
    </div>
  )
}
