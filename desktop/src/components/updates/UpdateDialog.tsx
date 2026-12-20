import { Marked } from 'marked'
import { useRef } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { type UpdateStep, useUpdateStore } from '@/stores/updateStore'

import './release-notes.css'

// HTML in the notes is left out, so nothing in a release's notes can run in the app
const markdown = new Marked({ renderer: { html: () => '' } })

interface UpdateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Offers an update, says what's changed, and installs it. `updateStore` runs it. */
export function UpdateDialog({ open, onOpenChange }: UpdateDialogProps) {
  const step = useUpdateStore(state => state.step)
  // It stays open while the update downloads, which can't be stopped
  const downloading = step.step === 'downloading'
  // Each step's main button has focus, not the first link in the notes. The dialog
  // focuses it as it opens, and the button itself as the step changes
  const main = useRef<HTMLButtonElement>(null)
  const focusMain = (button: HTMLButtonElement | null) => {
    main.current = button
    button?.focus()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={open => {
        if (!downloading) onOpenChange(open)
      }}
    >
      <DialogContent showCloseButton={!downloading} initialFocus={main}>
        <Step
          step={step}
          focusMain={focusMain}
          close={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

interface StepProps {
  step: UpdateStep
  /** For the step's main button */
  focusMain: (button: HTMLButtonElement | null) => void
  close: () => void
}

function Step({ step, focusMain, close }: StepProps) {
  switch (step.step) {
    case 'checking':
      return (
        <>
          <Header title="Checking for updates" />
          <Spinner className="mx-auto my-6 size-5" />
        </>
      )
    case 'available':
      return (
        <>
          <Header
            title="There's a new version"
            description={`Kitchen Sink ${step.update.version} is out, and you have ${step.update.currentVersion}.`}
          />
          <ReleaseNotes />
          <DialogFooter>
            <Button variant="ghost" onClick={close}>
              Remind me later
            </Button>
            <Button
              variant="outline"
              onClick={() => useUpdateStore.getState().skip()}
            >
              Skip this version
            </Button>
            <Button
              ref={focusMain}
              onClick={() => void useUpdateStore.getState().install()}
            >
              Update now
            </Button>
          </DialogFooter>
        </>
      )
    case 'downloading':
      return (
        <>
          <Header title="Downloading the update" />
          <Progress fraction={step.progress} />
        </>
      )
    case 'ready':
      return (
        <>
          <Header
            title="Ready to restart"
            description="The update's installed, and is used once Kitchen Sink restarts."
          />
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              Later
            </Button>
            <Button
              ref={focusMain}
              onClick={() => void useUpdateStore.getState().restart()}
            >
              Restart now
            </Button>
          </DialogFooter>
        </>
      )
    case 'up-to-date':
      return (
        <>
          <Header
            title="You're up to date"
            description={`Kitchen Sink ${step.version} is the newest version.`}
          />
          <DialogFooter>
            <Button ref={focusMain} onClick={close}>
              OK
            </Button>
          </DialogFooter>
        </>
      )
    case 'failed':
      return (
        <>
          <Header title="Something went wrong" description={step.message} />
          <DialogFooter>
            <Button ref={focusMain} onClick={close}>
              OK
            </Button>
          </DialogFooter>
        </>
      )
  }
}

function Header({
  title,
  description,
}: {
  title: string
  description?: string
}) {
  return (
    <DialogHeader>
      <DialogTitle>{title}</DialogTitle>
      {description && <DialogDescription>{description}</DialogDescription>}
    </DialogHeader>
  )
}

/** The notes of every release since the version that's installed. */
function ReleaseNotes() {
  const notes = useUpdateStore(state => state.notes)

  if (notes === 'loading') return <Spinner className="mx-auto my-6 size-5" />
  if (notes === 'failed' || !notes.length) {
    return (
      <p className="text-sm text-muted-foreground">
        {notes === 'failed'
          ? "The release notes couldn't be read."
          : 'There are no notes for this version.'}
      </p>
    )
  }
  const html = markdown.parse(notes.join('\n\n---\n\n'), { async: false })
  return (
    <div
      className="release-notes max-h-72 overflow-y-auto rounded-md border p-3"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

/** How much is downloaded. It's empty until the size is known. */
function Progress({ fraction }: { fraction: number | null }) {
  const percent = fraction === null ? null : Math.round(fraction * 100)
  return (
    <div
      role="progressbar"
      aria-label="Downloaded"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent ?? undefined}
      className="my-4 h-2 overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full rounded-full bg-primary transition-[width]"
        style={{ width: `${percent ?? 0}%` }}
      />
    </div>
  )
}
