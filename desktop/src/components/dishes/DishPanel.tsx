import { CommandButton } from '@/components/commands/CommandButton'
import { Empty, EmptyDescription } from '@/components/ui/empty'
import { useSelectedDish } from '@/hooks/useSelectedDish'
import { toCommands } from '@/lib/commands'
import { dishCommands } from '@/lib/dishes'

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

/** The selected dish's details, and what can be done to it. */
export function DishPanel() {
  const dish = useSelectedDish()
  if (!dish) {
    return (
      <Empty className="p-6">
        <EmptyDescription>Select a dish to see more about it</EmptyDescription>
      </Empty>
    )
  }

  const details = [
    { name: 'Status', value: dish.done ? 'Done' : 'To do' },
    { name: 'Added', value: dateFormat.format(dish.createdAt * 1000) },
    { name: 'From', value: dish.via },
  ]
  return (
    <div className="space-y-4 p-4 text-sm">
      <p className="font-medium [overflow-wrap:anywhere] select-text">
        {dish.text}
      </p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
        {details.map(({ name, value }) => (
          <div key={name} className="contents">
            <dt className="text-muted-foreground">{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="-ml-2 flex">
        {toCommands(dishCommands(dish)).map(command => (
          <CommandButton key={command.id} command={command} />
        ))}
      </div>
    </div>
  )
}
