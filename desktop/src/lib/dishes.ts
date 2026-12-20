import { writeText } from '@tauri-apps/plugin-clipboard-manager'
import {
  CircleCheckIcon,
  CircleIcon,
  CopyIcon,
  type LucideIcon,
  Trash2Icon,
  UtensilsIcon,
} from 'lucide-react'

import { commands, type Dish } from './bindings'
import type { CommandDefinitions } from './commands'

/** The id of the field that adds one, so that the New Dish command can find it. */
export const ADD_DISH_ID = 'add-dish'

export type DishFilter = 'all' | 'todo' | 'done'

/** Ways to narrow down the list, in order. Each is a row in the left sidebar. */
export const DISH_FILTERS: {
  id: DishFilter
  label: string
  icon: LucideIcon
  matches: (dish: Dish) => boolean
}[] = [
  { id: 'all', label: 'All', icon: UtensilsIcon, matches: () => true },
  { id: 'todo', label: 'To do', icon: CircleIcon, matches: dish => !dish.done },
  {
    id: 'done',
    label: 'Done',
    icon: CircleCheckIcon,
    matches: dish => dish.done,
  },
]

/**
 * What can be done to a dish. Its right-click menu, its panel and, while it's selected,
 * the palette all use these.
 */
export function dishCommands({ id, text, done }: Dish) {
  return {
    'dish-done': {
      label: done ? 'Mark as To Do' : 'Tick Off',
      group: 'Dish',
      icon: done ? CircleIcon : CircleCheckIcon,
      shortcut: 'Mod+D',
      keywords: 'done complete finish',
      run: async () => {
        await commands.setDishDone(id, !done)
      },
    },
    'dish-copy': {
      label: 'Copy Text',
      group: 'Dish',
      icon: CopyIcon,
      shortcut: 'Mod+Shift+C',
      run: () => writeText(text),
    },
    'dish-delete': {
      label: 'Delete',
      group: 'Dish',
      icon: Trash2Icon,
      shortcut: 'Mod+Backspace',
      whileTyping: false,
      keywords: 'remove',
      run: async () => {
        await commands.deleteDish(id)
      },
    },
  } satisfies CommandDefinitions
}

export type DishCommandId = keyof ReturnType<typeof dishCommands>
