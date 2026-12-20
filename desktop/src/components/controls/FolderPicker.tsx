import { open } from '@tauri-apps/plugin-dialog'
import { XIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { toastError } from '@/lib/toast'

import { IconButton } from './IconButton'

interface FolderPickerProps {
  /** The folder's path, or none */
  value: string | null
  onChange: (folder: string | null) => void
}

/** Chooses a folder with the system's own dialog. */
export function FolderPicker({ value, onChange }: FolderPickerProps) {
  async function choose() {
    const folder = await open({
      directory: true,
      ...(value !== null && { defaultPath: value }),
    })
    if (folder !== null) onChange(folder)
  }

  return (
    <div className="flex min-w-0 items-center gap-1">
      {value !== null && (
        <>
          <span title={value} className="truncate text-muted-foreground">
            {value.split(/[\\/]/).findLast(Boolean) ?? value}
          </span>
          <IconButton label="Clear" onClick={() => onChange(null)}>
            <XIcon />
          </IconButton>
        </>
      )}
      <Button
        size="sm"
        variant="outline"
        aria-label="Choose a folder"
        onClick={() =>
          void choose().catch(error =>
            toastError("Couldn't choose a folder", error)
          )
        }
      >
        Choose…
      </Button>
    </div>
  )
}
