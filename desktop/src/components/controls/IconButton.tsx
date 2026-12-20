import { cn } from 'cn'
import type { ComponentProps } from 'react'

import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface IconButtonProps extends ComponentProps<typeof Button> {
  /** What it does. Shown as a tooltip, and read out by screen readers */
  label: string
  /** As it's shown to the user, such as `⌘1` */
  shortcut?: string | undefined
  /** For one that switches something on and off */
  pressed?: boolean
}

/** A button with only an icon in it, which is its child. */
export function IconButton({
  label,
  shortcut,
  pressed,
  className,
  ...props
}: IconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            aria-pressed={pressed}
            className={cn('text-icon aria-pressed:text-active', className)}
            {...props}
          />
        }
      />
      <TooltipContent>
        {label}
        {shortcut && <Kbd>{shortcut}</Kbd>}
      </TooltipContent>
    </Tooltip>
  )
}
