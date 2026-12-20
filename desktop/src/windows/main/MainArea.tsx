import { CrashOn } from '@/components/debug/CrashOn'
import { AddDish } from '@/components/dishes/AddDish'
import { DishList } from '@/components/dishes/DishList'

export function MainArea() {
  return (
    <main className="flex h-full flex-col">
      <AddDish />
      <DishList />
      {import.meta.env.DEV && <CrashOn event="debug:crash-main" />}
    </main>
  )
}
