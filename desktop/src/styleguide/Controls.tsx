import {
  BoldIcon,
  InboxIcon,
  ItalicIcon,
  PanelLeftIcon,
  PlusIcon,
  TrashIcon,
  UnderlineIcon,
} from 'lucide-react'

import { IconButton } from '@/components/controls/IconButton'
import { IconTabsList } from '@/components/controls/IconTabsList'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Kbd, KbdGroup } from '@/components/ui/kbd'
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

import { Example } from './Example'

const BUTTONS = [
  'default',
  'outline',
  'secondary',
  'ghost',
  'destructive',
  'link',
] as const
const SIZES = ['lg', 'default', 'sm', 'xs'] as const
const BADGES = [
  'default',
  'secondary',
  'outline',
  'destructive',
  'ghost',
] as const
const TABS = [
  { value: 'one', label: 'Washing up', icon: InboxIcon },
  { value: 'two', label: 'Drying', icon: PlusIcon },
  { value: 'three', label: 'Away', icon: TrashIcon },
]

export function Controls() {
  return (
    <div className="grid grid-cols-2 gap-x-10 gap-y-6">
      <Example title="Button">
        {BUTTONS.map(variant => (
          <Button key={variant} variant={variant}>
            {variant}
          </Button>
        ))}
        <Button disabled>disabled</Button>
      </Example>
      <Example title="Button sizes, and with an icon">
        {SIZES.map(size => (
          <Button key={size} size={size} variant="outline">
            {size}
          </Button>
        ))}
        <Button size="sm">
          <PlusIcon data-icon="inline-start" /> Add
        </Button>
      </Example>
      <Example title="IconButton: plain, switched on, disabled">
        <IconButton label="Show the sidebar" shortcut="Mod+1">
          <PanelLeftIcon />
        </IconButton>
        <IconButton label="Hide the sidebar" pressed>
          <PanelLeftIcon />
        </IconButton>
        <IconButton label="Delete" disabled>
          <TrashIcon />
        </IconButton>
      </Example>
      <Example title="ToggleGroup">
        <ToggleGroup defaultValue={['bold']} variant="outline">
          <ToggleGroupItem value="bold" aria-label="Bold">
            <BoldIcon />
          </ToggleGroupItem>
          <ToggleGroupItem value="italic" aria-label="Italic">
            <ItalicIcon />
          </ToggleGroupItem>
          <ToggleGroupItem value="underline" aria-label="Underline">
            <UnderlineIcon />
          </ToggleGroupItem>
        </ToggleGroup>
      </Example>
      <Example title="Tabs">
        <Tabs defaultValue="one">
          <TabsList>
            {TABS.map(({ value, label }) => (
              <TabsTrigger key={value} value={value}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </Example>
      <Example title="Badge">
        {BADGES.map(variant => (
          <Badge key={variant} variant={variant}>
            {variant}
          </Badge>
        ))}
      </Example>
      <Example title="IconTabsList, as it gets narrower">
        {['w-96', 'w-64', 'w-40'].map(width => (
          <Tabs key={width} defaultValue="one" className={width}>
            <IconTabsList tabs={TABS} />
          </Tabs>
        ))}
      </Example>
      <Example title="Avatar, in each size, as it is before its picture loads">
        {(['sm', 'default', 'lg'] as const).map(size => (
          <Avatar key={size} size={size}>
            <AvatarFallback>A</AvatarFallback>
          </Avatar>
        ))}
      </Example>
      <Example title="Kbd, Spinner and Separator">
        <KbdGroup>
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
        <Spinner />
        <Separator orientation="vertical" className="h-6" />
        <span className="text-sm">After a separator</span>
      </Example>
    </div>
  )
}
