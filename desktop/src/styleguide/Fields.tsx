import { ExampleForm } from '@/components/form/ExampleForm'

/**
 * The form at a dialog's width. The right sidebar in the app has it narrow, which is too
 * tall to fit here.
 */
export function Fields() {
  return (
    <div className="max-w-2xl">
      <ExampleForm />
    </div>
  )
}
