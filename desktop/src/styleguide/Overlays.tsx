import { CopyIcon, TrashIcon } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Kbd } from '@/components/ui/kbd'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

import type { SectionProps } from './sections'

export function MenuExample({ alone }: SectionProps) {
  return (
    <DropdownMenu defaultOpen={alone}>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        A dish
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Dinner plate</DropdownMenuLabel>
          <DropdownMenuItem>
            <CopyIcon /> Copy
            <DropdownMenuShortcut>⌘C</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem disabled>Put away</DropdownMenuItem>
          <DropdownMenuCheckboxItem checked>Washed</DropdownMenuCheckboxItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <TrashIcon /> Smash
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function PopoverExample({ alone }: SectionProps) {
  return (
    <div className="flex gap-64">
      <Popover defaultOpen={alone}>
        <PopoverTrigger render={<Button variant="outline" />}>
          Popover
        </PopoverTrigger>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>Dinner plate</PopoverTitle>
            <PopoverDescription>
              Anything can go in one of these.
            </PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
      <Tooltip defaultOpen={alone}>
        <TooltipTrigger render={<Button variant="outline" />}>
          Tooltip
        </TooltipTrigger>
        <TooltipContent>
          Wash up <Kbd>⌘W</Kbd>
        </TooltipContent>
      </Tooltip>
    </div>
  )
}

export function DialogExample({ alone }: SectionProps) {
  return (
    <Dialog defaultOpen={alone}>
      <DialogTrigger render={<Button variant="outline" />}>
        Dialog
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Put it away?</DialogTitle>
          <DialogDescription>
            Clicking outside a dialog closes it.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Not yet
          </DialogClose>
          <DialogClose render={<Button />}>Put it away</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function AlertDialogExample({ alone }: SectionProps) {
  return (
    <AlertDialog defaultOpen={alone}>
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Alert dialog
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Smash every plate?</AlertDialogTitle>
          <AlertDialogDescription>
            This can't be undone. An alert dialog has to be answered, so
            clicking outside it does nothing.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive">
            Smash them
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
