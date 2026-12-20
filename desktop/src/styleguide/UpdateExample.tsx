import type { Update } from '@tauri-apps/plugin-updater'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { UpdateDialog } from '@/components/updates/UpdateDialog'
import { type UpdateStep, useUpdateStore } from '@/stores/updateStore'

import type { SectionProps } from './sections'

// As much of one as the dialog shows. Installing it does nothing
const update = {
  version: '1.3.0',
  currentVersion: '1.2.3',
  downloadAndInstall: () => Promise.resolve(),
} as unknown as Update

const STEPS: [string, UpdateStep][] = [
  ['Checking', { step: 'checking' }],
  ['Available', { step: 'available', update }],
  ['Downloading', { step: 'downloading', progress: 0.4 }],
  ['Ready', { step: 'ready' }],
  ['Up to date', { step: 'up-to-date', version: '1.2.3' }],
  [
    'Failed',
    {
      step: 'failed',
      message: "Couldn't check for updates. The network is down",
    },
  ],
]

const NOTES = [
  '## Filters that stay put\n\n- The filter you chose is still there after a restart\n- Ticked-off dishes can be hidden, with **Hide Done**',
  '- Fewer crumbs in the sink\n- Dishes with very long lines are cut short [where they should be](https://kitchensink.danny.is)',
]

// Only this example uses the store, so it starts at the step that shows the most
useUpdateStore.setState({ step: STEPS[1]![1], notes: NOTES })

export function UpdateExample({ alone }: SectionProps) {
  const [open, setOpen] = useState(alone)
  return (
    <div className="flex flex-wrap gap-2">
      {STEPS.map(([label, step]) => (
        <Button
          key={label}
          variant="outline"
          onClick={() => {
            useUpdateStore.setState({ step, notes: NOTES })
            setOpen(true)
          }}
        >
          {label}
        </Button>
      ))}
      <UpdateDialog open={open} onOpenChange={setOpen} />
    </div>
  )
}
