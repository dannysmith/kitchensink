import { Field } from '@base-ui/react/field'
import { cn } from 'cn'
import type { ReactNode } from 'react'

interface FormFieldProps {
  label: ReactNode
  help?: ReactNode
  /** Takes the place of the help, and marks the control as invalid */
  error?: ReactNode
  required?: boolean
  disabled?: boolean
  /** How much of a limit has been used, such as the characters in a title */
  count?: { used: number; limit: number }
  /** For a checkbox or a switch: the label goes beside it */
  inline?: boolean
  /** In a `FormGrid`, takes the whole width */
  wide?: boolean
  /**
   * For a control that opens something, such as a select. Clicking a label usually
   * clicks its control, and that would open it
   */
  opens?: boolean
  /** The control. Any from `ui/` is connected to the label, help and error by itself */
  children: ReactNode
}

/** A control with its label, and help, a limit or an error. It fits any width. */
export function FormField({
  label,
  help,
  error,
  required = false,
  disabled = false,
  count,
  inline = false,
  wide = false,
  opens = false,
  children,
}: FormFieldProps) {
  const labelElement = (
    <Field.Label
      nativeLabel={!opens}
      {...(opens && { render: <div /> })}
      className="font-medium data-disabled:opacity-50"
    >
      {label}
      {required && (
        <>
          {' '}
          <span aria-hidden className="text-destructive">
            *
          </span>
          <span className="sr-only">(required)</span>
        </>
      )}
    </Field.Label>
  )

  return (
    <Field.Root
      invalid={Boolean(error)}
      disabled={disabled}
      className={cn(
        'min-w-0 gap-1.5 text-sm',
        inline
          ? 'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5'
          : 'flex flex-col',
        wide && 'col-span-full'
      )}
    >
      {inline ? (
        <>
          {children}
          {labelElement}
        </>
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-2">
            {labelElement}
            {count && (
              <span
                className={cn(
                  'text-xs text-muted-foreground tabular-nums',
                  count.used > count.limit && 'text-destructive'
                )}
              >
                {count.used} / {count.limit}
              </span>
            )}
          </div>
          {children}
        </>
      )}
      <FieldMessage
        help={help}
        error={error}
        className={cn(inline && 'col-start-2')}
      />
    </Field.Root>
  )
}

/** The help under a field, or the error in its place. */
export function FieldMessage({
  help,
  error,
  className,
}: {
  help?: ReactNode
  error?: ReactNode
  className?: string
}) {
  if (error) {
    return (
      <Field.Error match className={cn('text-xs text-destructive', className)}>
        {error}
      </Field.Error>
    )
  }
  return (
    help && (
      <Field.Description
        className={cn('text-xs text-pretty text-muted-foreground', className)}
      >
        {help}
      </Field.Description>
    )
  )
}
