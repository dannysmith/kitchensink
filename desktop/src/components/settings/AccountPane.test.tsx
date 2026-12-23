import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'

import { type Account, mockCommands } from '@/lib/bindings'
import { renderWithProviders } from '@/test/render'
import { Commands } from '@/windows/main/Commands'

import { AccountPane } from './AccountPane'

const ALICE: Account = {
  did: 'did:plc:alice',
  handle: 'alice.test',
  displayName: 'Alice',
  avatar: 'data:image/png;base64,cG5n',
}

// With the main window's commands, which its buttons run
const openPane = () =>
  renderWithProviders(
    <>
      <Commands />
      <AccountPane />
    </>
  )

// The picture only shows once it's loaded, which jsdom never does, so the app shows it
it('shows who is signed in', async () => {
  mockCommands({ getAccount: () => ALICE })
  openPane()

  expect(await screen.findByText('Alice')).toBeInTheDocument()
  expect(screen.getByText('@alice.test')).toBeInTheDocument()
})

it('names an account with no profile by its handle', async () => {
  mockCommands({
    getAccount: () => ({ ...ALICE, displayName: null, avatar: null }),
  })
  openPane()

  expect(await screen.findByText('alice.test')).toBeInTheDocument()
  expect(screen.getByText('A')).toBeInTheDocument()
})

it('signs out', async () => {
  const rust = mockCommands({ getAccount: () => ALICE, signOut: () => null })
  openPane()
  await userEvent.click(await screen.findByRole('button', { name: 'Sign Out' }))

  expect(rust.calls).toContainEqual({ command: 'signOut', args: {} })
})

it('signs in with the handle typed, and stops if asked', async () => {
  const rust = mockCommands({
    getAccount: () => null,
    suggestAccounts: () => [],
    // Under way until the browser comes back, which it doesn't here
    signIn: () => new Promise(() => {}),
    stopSigningIn: () => null,
  })
  openPane()
  const handle = await screen.findByRole('combobox', { name: 'Handle' })
  expect(screen.getByRole('button', { name: 'Sign In' })).toBeDisabled()

  await userEvent.type(handle, 'alice.test{Enter}')
  expect(rust.calls).toContainEqual({
    command: 'signIn',
    args: { handle: 'alice.test' },
  })
  expect(screen.getByText('Finish signing in in your browser')).toBeVisible()
  expect(handle).toBeDisabled()

  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(rust.calls).toContainEqual({ command: 'stopSigningIn', args: {} })
})

it('suggests accounts as a handle is typed, and only fills one in', async () => {
  const rust = mockCommands({
    getAccount: () => null,
    suggestAccounts: ({ typed }) =>
      'alice.test'.startsWith(typed)
        ? [{ ...ALICE, handle: 'alice.test' }]
        : [],
    signIn: () => new Promise(() => {}),
  })
  openPane()
  const handle = await screen.findByRole('combobox', { name: 'Handle' })

  await userEvent.type(handle, 'al')
  expect(
    await screen.findByRole('option', { name: 'Alice @alice.test' })
  ).toBeVisible()
  expect(rust.calls).toContainEqual({
    command: 'suggestAccounts',
    args: { typed: 'al' },
  })

  // Choosing it fills it in, and Enter then signs in
  await userEvent.keyboard('{ArrowDown}{Enter}')
  expect(handle).toHaveValue('alice.test')
  expect(rust.calls.map(call => call.command)).not.toContain('signIn')
  await userEvent.keyboard('{Enter}')
  expect(rust.calls).toContainEqual({
    command: 'signIn',
    args: { handle: 'alice.test' },
  })
})
