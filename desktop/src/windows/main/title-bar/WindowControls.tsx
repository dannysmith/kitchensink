import { getCurrentWindow } from '@tauri-apps/api/window'
import { cn } from 'cn'
import { CopyIcon, MinusIcon, SquareIcon, XIcon } from 'lucide-react'
import type { ComponentProps } from 'react'

/** Minimise, maximise and close, for Windows, where the page draws the title bar. */
export function WindowControls({ maximized }: { maximized: boolean }) {
  const appWindow = () => getCurrentWindow()
  return (
    // Right to the window's edge, so they can be hit without aiming
    <div className="-mr-2 ml-1 flex h-full">
      <Control
        aria-label="Minimize"
        onClick={() => void appWindow().minimize()}
        className="hover:bg-accent"
      >
        <MinusIcon />
      </Control>
      <Control
        aria-label={maximized ? 'Restore' : 'Maximize'}
        onClick={() => void appWindow().toggleMaximize()}
        className="hover:bg-accent"
      >
        {maximized ? <CopyIcon className="-scale-x-100" /> : <SquareIcon />}
      </Control>
      <Control
        aria-label="Close"
        onClick={() => void appWindow().close()}
        className="hover:bg-destructive hover:text-background"
      >
        <XIcon />
      </Control>
    </div>
  )
}

function Control({ className, ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      // As on Windows, Tab doesn't stop at them. Alt+F4 and Win+↑ do the same
      tabIndex={-1}
      className={cn(
        'flex w-11 items-center justify-center text-icon [&_svg]:size-3.5',
        className
      )}
      {...props}
    />
  )
}
