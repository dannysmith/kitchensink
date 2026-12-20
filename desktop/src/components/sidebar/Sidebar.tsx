import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** A titled list of `SidebarRow`s. */
export function SidebarSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="p-2">
      <h2 className="px-2 pb-1 text-xs font-medium text-muted-foreground">
        {title}
      </h2>
      <ul>{children}</ul>
    </section>
  )
}

interface SidebarRowProps {
  icon: LucideIcon
  label: string
  count?: number | undefined
  /** Whether it's what the main area is showing */
  selected: boolean
  onClick: () => void
}

/** Somewhere to go, or a way to narrow down what's in the main area. */
export function SidebarRow({
  icon: Icon,
  label,
  count,
  selected,
  onClick,
}: SidebarRowProps) {
  return (
    <li>
      <button
        type="button"
        aria-current={selected || undefined}
        onClick={onClick}
        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm aria-current:bg-foreground/10 aria-current:font-medium"
      >
        <Icon className="size-4 shrink-0 text-icon" />
        <span className="flex-1 truncate">{label}</span>
        {count !== undefined && (
          <span className="text-xs font-normal text-muted-foreground tabular-nums">
            {count}
          </span>
        )}
      </button>
    </li>
  )
}
