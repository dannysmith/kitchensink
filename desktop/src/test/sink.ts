import { events, mockCommands, type Dish } from '@/lib/bindings'
import { connectQueries } from '@/lib/query-client'

type Handlers = Parameters<typeof mockCommands>[0]

/**
 * Stands in for Rust's sink, with dishes that have these texts, the first the newest.
 * Like the real one, it says when the dishes change. `instead` replaces any of its
 * commands, such as to make one fail.
 */
export async function fakeSink(texts: string[], instead: Handlers = {}) {
  const dish = (id: number, text: string): Dish => ({
    id: String(id),
    text,
    createdAt: 1_800_000_000,
    done: false,
    via: 'desktop',
  })
  let dishes = texts.map((text, index) => dish(texts.length - index, text))
  const changed = async () => {
    await events.dishesChanged.emit()
    return null
  }

  const rust = mockCommands({
    listDishes: () => dishes,
    addDish({ text }) {
      const added = dish(dishes.length + 1, text)
      dishes = [added, ...dishes]
      void changed()
      return added
    },
    setDishDone({ id, done }) {
      dishes = dishes.map(dish => (dish.id === id ? { ...dish, done } : dish))
      return changed()
    },
    deleteDish({ id }) {
      dishes = dishes.filter(dish => dish.id !== id)
      return changed()
    },
    ...instead,
  })
  // After the fake's in place, because a new one forgets who was listening
  await connectQueries()
  return rust
}
