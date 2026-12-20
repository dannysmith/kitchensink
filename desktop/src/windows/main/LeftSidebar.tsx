import { DishFilters } from '@/components/dishes/DishFilters'

export function LeftSidebar() {
  return (
    <nav aria-label="Sidebar" className="h-full overflow-y-auto bg-muted">
      <DishFilters />
    </nav>
  )
}
