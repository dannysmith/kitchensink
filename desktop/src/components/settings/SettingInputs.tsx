import { NumberField } from '@base-ui/react/number-field'
import { MinusIcon, PlusIcon } from 'lucide-react'
import type { ComponentProps } from 'react'

import { Input } from '@/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { useDraft } from '@/hooks/useDraft'

interface SettingInputProps extends Omit<
  ComponentProps<typeof Input>,
  'value' | 'onChange'
> {
  value: string
  onSave: (value: string) => Promise<void>
}

/** Text that's saved on Enter, or when the user leaves the field. */
export function SettingInput({ value, onSave, ...props }: SettingInputProps) {
  const { draft, setDraft, save } = useDraft(value, onSave)
  return (
    <Input
      {...props}
      value={draft}
      onChange={event => setDraft(event.target.value)}
      onBlur={() => void save()}
      onKeyDown={event => {
        if (event.key === 'Enter') void save()
      }}
    />
  )
}

interface SettingNumberProps {
  value: number
  onSave: (value: number) => Promise<void>
  min: number
  max: number
  step?: number
}

/** A number, saved in the same way. Leaving it empty puts back what was there. */
export function SettingNumber({
  value,
  onSave,
  min,
  max,
  step = 1,
}: SettingNumberProps) {
  const { draft, setDraft, save } = useDraft<number | null>(
    value,
    async next => {
      // The field itself only keeps to its limits once the user's left it
      if (next !== null) await onSave(Math.min(Math.max(next, min), max))
    }
  )
  return (
    <NumberField.Root
      min={min}
      max={max}
      step={step}
      value={draft}
      onValueChange={next => setDraft(next)}
      onValueCommitted={next => void save(next)}
    >
      <NumberField.Group render={<InputGroup className="h-8 w-28" />}>
        <NumberField.Input
          render={<InputGroupInput className="tabular-nums" />}
          // Leaving the field is what saves it, and puts it within its limits
          onKeyDown={event => {
            if (event.key !== 'Enter') return
            event.currentTarget.blur()
            event.currentTarget.focus()
          }}
        />
        <InputGroupAddon align="inline-end" className="gap-0">
          <NumberField.Decrement
            render={<InputGroupButton size="icon-xs" aria-label="Decrease" />}
          >
            <MinusIcon />
          </NumberField.Decrement>
          <NumberField.Increment
            render={<InputGroupButton size="icon-xs" aria-label="Increase" />}
          >
            <PlusIcon />
          </NumberField.Increment>
        </InputGroupAddon>
      </NumberField.Group>
    </NumberField.Root>
  )
}
