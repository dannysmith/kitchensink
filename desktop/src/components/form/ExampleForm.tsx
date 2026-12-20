import { Field } from '@base-ui/react/field'
import { type SubmitEvent, useState } from 'react'

import { TagInput } from '@/components/controls/TagInput'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/lib/toast'

import { FormField } from './FormField'
import { FormGrid } from './FormGrid'

const ROOMS = [
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'utility', label: 'Utility room' },
  { value: 'garage', label: 'Garage' },
]
const SOAPS = ['Fairy', 'Ecover', 'Bio-D', 'Method']
const TITLE_LIMIT = 24

/**
 * One of every kind of field, to copy from. It's the same form at any width. Nothing's
 * done with what's in it.
 */
export function ExampleForm() {
  const [name, setName] = useState('')
  const [title, setTitle] = useState('A title that goes on for too long')
  const [tags, setTags] = useState(['plates', 'cups'])
  const [submitted, setSubmitted] = useState(false)

  const errors = {
    // Not until the user's tried, or it'd be told off before it's begun
    name: submitted && !name.trim() && 'A sink needs a name',
    title: title.length > TITLE_LIMIT && "That's longer than the list can show",
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    const wrong = !name.trim() ? 'name' : errors.title ? 'title' : null
    if (wrong) {
      const field = event.currentTarget.elements.namedItem(wrong)
      if (field instanceof HTMLElement) field.focus()
      return
    }
    toast.success('That all looks right')
  }

  return (
    // The browser's own messages would cover ours
    <form noValidate onSubmit={submit}>
      <FormGrid>
        <FormField
          label="Name"
          help="What to call the sink"
          error={errors.name}
          required
        >
          <Input
            name="name"
            placeholder="Kitchen"
            value={name}
            onChange={event => setName(event.target.value)}
          />
        </FormField>
        <FormField
          label="Title"
          count={{ used: title.length, limit: TITLE_LIMIT }}
          error={errors.title}
        >
          <Input
            name="title"
            value={title}
            onChange={event => setTitle(event.target.value)}
          />
        </FormField>
        <FormField label="Room" opens>
          <Select items={ROOMS} defaultValue="kitchen">
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROOMS.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="Soap" help="Type to search">
          <Combobox items={SOAPS}>
            <ComboboxInput placeholder="Pick one" />
            <ComboboxContent>
              <ComboboxEmpty>No soap by that name</ComboboxEmpty>
              <ComboboxList>
                {(soap: string) => (
                  <ComboboxItem key={soap} value={soap}>
                    {soap}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </FormField>
        <FormField label="Tags" help="Enter or a comma adds one" wide>
          <TagInput
            value={tags}
            onValueChange={setTags}
            suggestions={['pans', 'glasses']}
          />
        </FormField>
        <FormField label="Notes" wide>
          <Textarea placeholder="It grows as you type" />
        </FormField>
        <FormField label="Water">
          <RadioGroup defaultValue="hot" className="gap-2">
            {['hot', 'cold'].map(value => (
              <Field.Item key={value} className="flex items-center gap-2">
                <RadioGroupItem value={value} />
                <Field.Label>{value}</Field.Label>
              </Field.Item>
            ))}
          </RadioGroup>
        </FormField>
        <div className="space-y-3">
          <FormField label="Rinse first" help="For the pans" inline>
            <Checkbox defaultChecked />
          </FormField>
          <FormField label="Extractor fan" inline>
            <Switch defaultChecked />
          </FormField>
          <FormField label="Waste disposal" disabled inline>
            <Switch />
          </FormField>
        </div>
        <div className="col-span-full">
          <Button type="submit" size="sm">
            Check the form
          </Button>
        </div>
      </FormGrid>
    </form>
  )
}
