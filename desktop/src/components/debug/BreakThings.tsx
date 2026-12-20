import { Button } from '@/components/ui/button'
import { commands } from '@/lib/bindings'

/** Ways to go wrong, each of which should end up in the log. */
const BREAKAGES = {
  'Crash this panel': () => window.dispatchEvent(new Event('debug:crash-main')),
  'Crash the window': () =>
    window.dispatchEvent(new Event('debug:crash-window')),
  'Throw in a click': () => {
    throw new Error('Thrown on purpose, in a click')
  },
  'Reject a promise': () =>
    void Promise.reject(new Error('Rejected on purpose')),
  'Fail in Rust': () => void commands.debugFail(),
  'Panic in Rust': () => void commands.debugPanic(),
}

/** Dev only. Breaks the app on purpose, to see what it does about it. */
export function BreakThings() {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {Object.entries(BREAKAGES).map(([label, breakIt]) => (
        <Button key={label} size="sm" variant="outline" onClick={breakIt}>
          {label}
        </Button>
      ))}
    </div>
  )
}
