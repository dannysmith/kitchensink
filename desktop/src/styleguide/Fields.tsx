import { useState } from 'react'

import { TagInput } from '@/components/controls/TagInput'
import { FormField } from '@/components/form/FormField'
import { FormGrid } from '@/components/form/FormGrid'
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
import { Field } from '@base-ui/react/field'

const ROOMS = [
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'utility', label: 'Utility room' },
  { value: 'garage', label: 'Garage' },
]
const SOAPS = ['Fairy', 'Ecover', 'Bio-D', 'Method']

/** Fields to type in or pick from. */
function TextFields() {
  const [title, setTitle] = useState('A title that goes on for too long')
  const [tags, setTags] = useState(['plates', 'cups'])

  return (
    <FormGrid>
      <FormField label="Name" help="What to call the sink" required>
        <Input placeholder="Kitchen" />
      </FormField>
      <FormField
        label="Title"
        count={{ used: title.length, limit: 24 }}
        error={title.length > 24 && "That's longer than the list can show"}
      >
        <Input value={title} onChange={e => setTitle(e.target.value)} />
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
    </FormGrid>
  )
}

/** Fields with everything to choose from showing. */
function ChoiceFields() {
  return (
    <FormGrid>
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
    </FormGrid>
  )
}

/** The same fields in a sidebar's width and in a dialog's. */
export function Fields() {
  return (
    <div className="flex items-start gap-10">
      <div className="w-60 shrink-0">
        <TextFields />
      </div>
      <div className="w-40 shrink-0">
        <ChoiceFields />
      </div>
      <div className="min-w-0 flex-1 space-y-5">
        <TextFields />
        <ChoiceFields />
      </div>
    </div>
  )
}
