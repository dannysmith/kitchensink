import { Button } from '@/components/ui/button'
import { BREAKAGES } from '@/lib/debug'

/** Dev only. Breaks the app on purpose, to see what it does about it. */
export function BreakThings() {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {Object.values(BREAKAGES).map(({ label, run }) => (
        <Button key={label} size="sm" variant="outline" onClick={run}>
          {label}
        </Button>
      ))}
    </div>
  )
}
