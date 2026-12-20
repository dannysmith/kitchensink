import { SelectList } from '@/components/controls/SelectList'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'
import { useDishesQuery } from '@/hooks/queries/useDishesQuery'
import { useCommands } from '@/hooks/useCommands'
import { useSelectedDish } from '@/hooks/useSelectedDish'
import type { Dish } from '@/lib/bindings'
import { runCommand } from '@/lib/commands'
import { DISH_FILTERS, dishCommands } from '@/lib/dishes'
import { showContextMenu } from '@/lib/menu'
import { useDishStore } from '@/stores/dishStore'

const NO_COMMANDS = {}

export function DishList() {
  const { data: dishes } = useDishesQuery()
  const filter = useDishStore(state => state.filter)
  const selectedId = useDishStore(state => state.selectedId)
  const selected = useSelectedDish()

  // So the palette and the shortcuts act on the selected dish
  useCommands(selected ? dishCommands(selected) : NO_COMMANDS)

  if (!dishes) return null
  const matches = DISH_FILTERS.find(({ id }) => id === filter)?.matches
  const showing = dishes.filter(dish => matches?.(dish))
  if (!showing.length) return <NoDishes none={!dishes.length} />

  return (
    <SelectList
      // A change of filter isn't the selected dish going, so it starts again
      key={filter}
      label="Dishes"
      items={showing}
      selectedId={selectedId}
      onSelect={id => useDishStore.getState().select(id)}
      isChecked={dish => dish.done}
      onContextMenu={dish => void showContextMenu(dishCommands(dish))}
    >
      {dish => <DishRow dish={dish} />}
    </SelectList>
  )
}

function DishRow({ dish }: { dish: Dish }) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox
        checked={dish.done}
        // For the mouse. The list itself says whether a dish is done, and ⌘D changes it
        aria-hidden
        tabIndex={-1}
        onCheckedChange={() =>
          void runCommand({
            id: 'dish-done',
            ...dishCommands(dish)['dish-done'],
          })
        }
      />
      <span
        data-done={dish.done || undefined}
        className="truncate data-done:text-muted-foreground data-done:line-through"
      >
        {dish.text}
      </span>
    </div>
  )
}

function NoDishes({ none }: { none: boolean }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{none ? 'The sink is empty' : 'Nothing here'}</EmptyTitle>
        <EmptyDescription>
          {none
            ? 'Type something above and press Enter to drop it in'
            : 'No dishes match this filter'}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
