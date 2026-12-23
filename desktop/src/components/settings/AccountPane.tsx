import { Autocomplete } from '@base-ui/react/autocomplete'
import { useState } from 'react'

import { FormField } from '@/components/form/FormField'
import { SettingGroup } from '@/components/settings/SettingRow'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { useSignInMutation } from '@/hooks/mutations/useSignInMutation'
import { useAccountQuery } from '@/hooks/queries/useAccountQuery'
import { useAccountSuggestionsQuery } from '@/hooks/queries/useAccountSuggestionsQuery'
import { type Account, commands, type Suggestion } from '@/lib/bindings'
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

/** An account's picture, name and handle, the same wherever one's shown. */
function AccountLabel({
  account,
  size,
}: {
  account: Account | Suggestion
  size: 'default' | 'lg'
}) {
  const name = account.displayName ?? account.handle ?? account.did

  return (
    <>
      <Avatar size={size}>
        {account.avatar && <AvatarImage src={account.avatar} alt="" />}
        {/* Only in place of the picture, so not read out before the name */}
        <AvatarFallback aria-hidden>
          {name.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{name}</div>
        {account.handle && (
          <div className="truncate text-muted-foreground">
            @{account.handle}
          </div>
        )}
      </div>
    </>
  )
}

function SignedIn({ account }: { account: Account }) {
  return (
    <div className="flex items-center gap-3 p-3 text-sm">
      <AccountLabel account={account} size="lg" />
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
  const found = useAccountSuggestionsQuery(handle).data
  // The last ones stay until the next arrive, but not once the field's empty
  const suggestions = handle.trim() ? (found ?? []) : []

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
          {/* Choosing a suggestion only fills it in, so it's signed in with like any
              typed handle. shadcn has no autocomplete, and Base UI's has the same
              popup and items as its combobox, so it wears shadcn's combobox */}
          <Autocomplete.Root
            items={suggestions}
            filter={null}
            value={handle}
            onValueChange={setHandle}
            itemToStringValue={(account: Suggestion) => account.handle}
            disabled={signIn.isPending}
          >
            <Autocomplete.Input
              render={
                <Input
                  // A dev build only signs in to the local PDS
                  placeholder={
                    import.meta.env.DEV ? 'alice.test' : 'you.bsky.social'
                  }
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                />
              }
            />
            <ComboboxContent className="data-empty:hidden">
              <ComboboxList>
                {(account: Suggestion) => (
                  <ComboboxItem
                    key={account.did}
                    value={account}
                    className="pr-2"
                  >
                    <AccountLabel account={account} size="default" />
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Autocomplete.Root>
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
