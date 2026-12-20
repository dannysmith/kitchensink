import { BreakThings } from '@/components/debug/BreakThings'
import { CrashOn } from '@/components/debug/CrashOn'
import { useAppVersionQuery } from '@/hooks/queries/useAppVersionQuery'

export function MainArea() {
  const { data: version } = useAppVersionQuery()

  return (
    <main className="h-full overflow-y-auto p-4 text-sm">
      Main area
      {version && <p className="text-muted-foreground">Version {version}</p>}
      {import.meta.env.DEV && <BreakThings />}
      {import.meta.env.DEV && <CrashOn event="debug:crash-main" />}
    </main>
  )
}
