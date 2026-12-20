import { create } from 'zustand'

import type { DishFilter } from '@/lib/dishes'

interface DishState {
  filter: DishFilter
  /** The selected dish, if there is one */
  selectedId: string | null
}

interface DishActions {
  showFilter: (filter: DishFilter) => void
  select: (id: string | null) => void
}

/** Which dishes are showing, and which is selected. The dishes themselves are a query. */
export const useDishStore = create<DishState & DishActions>(set => ({
  filter: 'all',
  selectedId: null,

  showFilter(filter) {
    set({ filter, selectedId: null })
  },
  select(selectedId) {
    set({ selectedId })
  },
}))
