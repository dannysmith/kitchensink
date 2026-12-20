import { useHotkeys } from '@tanstack/react-hotkeys'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { SettingsIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { IconButton } from '@/components/controls/IconButton'
import { useAddDishMutation } from '@/hooks/mutations/useAddDishMutation'
import { commands } from '@/lib/bindings'

/**
 * A field to drop a line into the sink from anywhere. Enter adds it and Escape closes it,
 * and so does clicking anywhere else.
 */
export function QuickPane() {
  const [text, setText] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const { mutate, isPending } = useAddDishMutation()

  // Each time it's shown, ready to type
  useEffect(() => {
    const listening = getCurrentWindow().onFocusChanged(({ payload }) => {
      if (payload) field.current?.select()
    })
    return () => void listening.then(stop => stop())
  }, [])

  const close = () => void commands.hideQuickPane()
  useHotkeys([
    { hotkey: 'Escape', callback: close, options: { ignoreInputs: false } },
  ])

  return (
    <form
      className="flex h-full items-center p-6"
      onSubmit={event => {
        event.preventDefault()
        if (!text.trim() || isPending) return
        mutate(text, {
          onSuccess: () => {
            setText('')
            close()
          },
        })
      }}
    >
      <div className="flex flex-1 items-center gap-2 rounded-xl border bg-popover p-2 pl-4 shadow-xl">
        <input
          ref={field}
          aria-label="New dish"
          placeholder="Drop something in the sink"
          value={text}
          onChange={event => setText(event.target.value)}
          className="h-10 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        <IconButton
          label="Quick Pane Settings"
          onClick={() =>
            void commands.runCommandIn('main', 'quick-pane-settings')
          }
        >
          <SettingsIcon />
        </IconButton>
      </div>
    </form>
  )
}
