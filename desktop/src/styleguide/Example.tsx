import type { ReactNode } from 'react'

/** Some versions of a component, side by side. */
export function Example({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <h2 className="text-xs text-muted-foreground">{title}</h2>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}
