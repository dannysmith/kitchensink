import { useDishStore } from '@/stores/dishStore'

import { useDishesQuery } from './queries/useDishesQuery'

export function useSelectedDish() {
  const { data: dishes } = useDishesQuery()
  const selectedId = useDishStore(state => state.selectedId)
  return dishes?.find(dish => dish.id === selectedId)
}
