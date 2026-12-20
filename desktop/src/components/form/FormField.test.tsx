import { SettingRow } from '@/components/settings/SettingRow'
import { screen } from '@testing-library/react'
import type { ComponentType } from 'react'
import { describe, expect, it } from 'vitest'

import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { renderWithProviders } from '@/test/render'

import { FormField } from './FormField'

// Each control has to pick these up from the field by itself, so a new one that
// doesn't would go unlabelled without anything else noticing
describe.each<[string, ComponentType, 'textbox' | 'checkbox' | 'switch']>([
  ['Input', Input, 'textbox'],
  ['Textarea', Textarea, 'textbox'],
  ['Checkbox', Checkbox, 'checkbox'],
  ['Switch', Switch, 'switch'],
])('%s', (_, Control, role) => {
  it('is named by its label and described by its help', () => {
    renderWithProviders(
      <FormField label="Name" help="What to call it">
        <Control />
      </FormField>
    )
    const field = screen.getByRole(role, { name: 'Name' })
    expect(field).toHaveAccessibleDescription('What to call it')
    expect(field).not.toHaveAttribute('aria-invalid')
  })

  it('is marked invalid by an error, which takes the place of the help', () => {
    renderWithProviders(
      <FormField label="Name" help="What to call it" error="It needs a name">
        <Control />
      </FormField>
    )
    const field = screen.getByRole(role, { name: 'Name' })
    expect(field).toHaveAccessibleDescription('It needs a name')
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByText('What to call it')).not.toBeInTheDocument()
  })

  it('works the same in a settings row', () => {
    renderWithProviders(
      <SettingRow label="Name" help="What to call it">
        <Control />
      </SettingRow>
    )
    expect(
      screen.getByRole(role, { name: 'Name' })
    ).toHaveAccessibleDescription('What to call it')
  })
})

it('tells screen readers that a field is required', () => {
  renderWithProviders(
    <FormField label="Name" required>
      <Input />
    </FormField>
  )
  expect(
    screen.getByRole('textbox', { name: 'Name (required)' })
  ).toBeInTheDocument()
})
