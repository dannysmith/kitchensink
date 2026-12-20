import type { LucideIcon } from 'lucide-react'

import { TabsList, TabsTrigger } from '@/components/ui/tabs'

interface IconTab {
  value: string
  label: string
  icon: LucideIcon
}

/**
 * The list for `Tabs` when each has an icon. It fills the width it's given, and a label
 * that doesn't fit is left out, longest first.
 *
 * That's done with CSS alone. The icon and label are in a box one line high, which
 * wraps, and hides what's on the second line.
 */
export function IconTabsList({ tabs }: { tabs: readonly IconTab[] }) {
  return (
    <TabsList className="w-full">
      {tabs.map(({ value, label, icon: Icon }) => (
        <TabsTrigger
          key={value}
          value={value}
          aria-label={label}
          title={label}
          className="min-w-0"
        >
          <span className="flex h-5 min-w-0 flex-wrap content-start items-center justify-center gap-x-1.5 overflow-hidden">
            <Icon className="my-0.5 size-4" />
            <span>{label}</span>
          </span>
        </TabsTrigger>
      ))}
    </TabsList>
  )
}
