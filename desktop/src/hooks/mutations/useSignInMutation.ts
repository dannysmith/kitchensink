import { useMutation } from '@tanstack/react-query'

import { commands } from '@/lib/bindings'

/**
 * Signs in through the browser, as the account with this handle. It's under way until
 * the browser comes back, and `commands.stopSigningIn` ends it. Rust says when someone
 * has signed in, which is what shows the account.
 */
export function useSignInMutation() {
  return useMutation({
    mutationFn: (handle: string) => commands.signIn(handle),
    meta: { failure: "Couldn't sign in" },
  })
}
