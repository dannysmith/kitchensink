import { useState } from 'react'

import { FormField } from '@/components/form/FormField'
import { SettingGroup } from '@/components/settings/SettingRow'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { useSignInMutation } from '@/hooks/mutations/useSignInMutation'
import { useAccountQuery } from '@/hooks/queries/useAccountQuery'
import { type Account, commands } from '@/lib/bindings'
import { runCommandById } from '@/lib/commands'

/** Who's signed in, and signing in and out. */
export function AccountPane() {
  const account = useAccountQuery().data

  return (
    <>
      {/* Nothing until it's known, rather than a sign-in that might be wrong */}
      {account === undefined ? null : account ? (
        <SettingGroup title="Signed in as">
          <SignedIn account={account} />
        </SettingGroup>
      ) : (
        <SettingGroup title="Sign in">
          <SignIn />
        </SettingGroup>
      )}
      <p className="text-sm text-muted-foreground">
        Your dishes are kept in a private space on your atproto account, such as
        your Bluesky one. Only apps you let in can read them.
      </p>
    </>
  )
}

function SignedIn({ account }: { account: Account }) {
  const name = account.displayName ?? account.handle ?? account.did

  return (
    <div className="flex items-center gap-3 p-3 text-sm">
      <Avatar size="lg">
        {account.avatar && <AvatarImage src={account.avatar} alt="" />}
        <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{name}</div>
        {account.handle && (
          <div className="truncate text-muted-foreground">
            @{account.handle}
          </div>
        )}
      </div>
      <Button
        size="sm"
        variant="outline"
        onClick={() => void runCommandById('sign-out')}
      >
        Sign Out
      </Button>
    </div>
  )
}

function SignIn() {
  const [handle, setHandle] = useState('')
  const signIn = useSignInMutation()

  return (
    <form
      className="p-3"
      onSubmit={event => {
        event.preventDefault()
        signIn.mutate(handle)
      }}
    >
      <FormField
        label="Handle"
        help={
          signIn.isPending ? (
            <span className="inline-flex items-center gap-1.5">
              <Spinner className="size-3" />
              Finish signing in in your browser
            </span>
          ) : (
            'You sign in through your browser'
          )
        }
      >
        <div className="flex gap-2">
          <Input
            value={handle}
            onChange={event => setHandle(event.target.value)}
            disabled={signIn.isPending}
            // A dev build only signs in to the local PDS
            placeholder={import.meta.env.DEV ? 'alice.test' : 'you.bsky.social'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          {signIn.isPending ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => void commands.stopSigningIn()}
            >
              Cancel
            </Button>
          ) : (
            <Button type="submit" disabled={!handle.trim()}>
              Sign In
            </Button>
          )}
        </div>
      </FormField>
    </form>
  )
}
