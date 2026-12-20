import { type KeyboardEvent, useRef, useState } from 'react'

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  useComboboxAnchor,
} from '@/components/ui/combobox'

interface TagInputProps {
  value: string[]
  onValueChange: (tags: string[]) => void
  /** Offered while typing. Any other tag can still be typed */
  suggestions?: string[]
  placeholder?: string
  disabled?: boolean
}

/**
 * A field for any number of short words. Enter or a comma adds what's typed, or the
 * suggestion that's highlighted, and Backspace in an empty field takes the last one out.
 */
export function TagInput({
  value,
  onValueChange,
  suggestions = [],
  placeholder,
  disabled = false,
}: TagInputProps) {
  const [typed, setTyped] = useState('')
  const anchor = useComboboxAnchor()
  const highlighted = useRef<string | undefined>(undefined)

  function addTyped(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ',') return
    const text = typed.trim()
    // Base UI adds a suggestion itself. An empty Enter is left to submit the form
    if (!text || (event.key === 'Enter' && highlighted.current)) return
    event.preventDefault()

    const sameAs = (tag: string) => tag.toLowerCase() === text.toLowerCase()
    if (!value.some(sameAs)) {
      onValueChange([...value, suggestions.find(sameAs) ?? text])
    }
    setTyped('')
  }

  return (
    <Combobox
      multiple
      items={suggestions}
      value={value}
      onValueChange={onValueChange}
      inputValue={typed}
      onInputValueChange={setTyped}
      onItemHighlighted={item => {
        highlighted.current = item
      }}
      disabled={disabled}
    >
      <ComboboxChips ref={anchor}>
        {value.map(tag => (
          <ComboboxChip key={tag}>{tag}</ComboboxChip>
        ))}
        <ComboboxChipsInput
          placeholder={value.length ? undefined : placeholder}
          onKeyDown={addTyped}
        />
      </ComboboxChips>
      {/* Nothing to suggest is no reason to show an empty box */}
      <ComboboxContent anchor={anchor} className="data-empty:hidden">
        <ComboboxList>
          {(tag: string) => (
            <ComboboxItem key={tag} value={tag}>
              {tag}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
