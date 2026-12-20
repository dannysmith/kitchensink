import type { ReactNode } from 'react'

/** Lays out `FormField`s in one column, or in two where there's room for them. */
export function FormGrid({ children }: { children: ReactNode }) {
  return (
    <div className="@container">
      <div className="grid gap-x-4 gap-y-5 @lg:grid-cols-2">{children}</div>
    </div>
  )
}
