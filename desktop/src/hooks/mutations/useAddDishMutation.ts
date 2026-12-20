import { useMutation } from '@tanstack/react-query'

import { commands } from '@/lib/bindings'

/**
 * Drops a line of text into the sink. Rust says when the dishes have changed, which is
 * what refreshes the list.
 */
export function useAddDishMutation() {
  return useMutation({
    mutationFn: (text: string) => commands.addDish(text),
    meta: { failure: "Couldn't add that" },
  })
}
