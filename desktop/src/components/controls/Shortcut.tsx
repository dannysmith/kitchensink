import { type HotkeyChord, useFormatForDisplay } from '@tanstack/react-hotkeys'

import { Kbd, KbdGroup } from '@/components/ui/kbd'

/** A keyboard shortcut as this computer's keyboard has it, such as ⌘K or Ctrl K. */
export function Shortcut({ keys }: { keys: HotkeyChord }) {
  const format = useFormatForDisplay()
  return (
    <KbdGroup>
      {format(keys, { parts: true }).map(key => (
        <Kbd key={key}>{key}</Kbd>
      ))}
    </KbdGroup>
  )
}
