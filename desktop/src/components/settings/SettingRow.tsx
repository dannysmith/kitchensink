import { Field } from '@base-ui/react/field'
import type { ReactNode } from 'react'

import { FieldMessage } from '@/components/form/FormField'

/** A titled box of `SettingRow`s. */
export function SettingGroup({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="@container space-y-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <div className="divide-y rounded-lg border bg-card">{children}</div>
    </section>
  )
}

interface SettingRowProps {
  label: string
  /** What the setting is for. Most don't need any */
  help?: ReactNode
  error?: ReactNode
  disabled?: boolean
  /** For a control that opens something, as in `FormField` */
  opens?: boolean
  children: ReactNode
}

/** A setting, with its control at the end of the row, or below where it's narrow. */
export function SettingRow({
  label,
  help,
  error,
  disabled = false,
  opens = false,
  children,
}: SettingRowProps) {
  return (
    <Field.Root
      invalid={Boolean(error)}
      disabled={disabled}
      className="flex flex-col gap-2 p-3 text-sm @md:flex-row @md:items-center @md:justify-between @md:gap-6"
    >
      <div className="min-w-0 space-y-0.5">
        <Field.Label
          nativeLabel={!opens}
          {...(opens && { render: <div /> })}
          className="block data-disabled:opacity-50"
        >
          {label}
        </Field.Label>
        <FieldMessage help={help} error={error} />
      </div>
      <div className="min-w-0 shrink-0 @md:max-w-1/2">{children}</div>
    </Field.Root>
  )
}
