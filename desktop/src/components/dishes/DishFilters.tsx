import { SidebarRow, SidebarSection } from '@/components/sidebar/Sidebar'
import { useDishesQuery } from '@/hooks/queries/useDishesQuery'
import { DISH_FILTERS } from '@/lib/dishes'
import { useDishStore } from '@/stores/dishStore'

export function DishFilters() {
  const { data: dishes } = useDishesQuery()
  const filter = useDishStore(state => state.filter)

  return (
    <SidebarSection title="Dishes">
      {DISH_FILTERS.map(({ id, label, icon, matches }) => (
        <SidebarRow
          key={id}
          icon={icon}
          label={label}
          count={dishes?.filter(matches).length}
          selected={id === filter}
          onClick={() => useDishStore.getState().showFilter(id)}
        />
      ))}
    </SidebarSection>
  )
}
