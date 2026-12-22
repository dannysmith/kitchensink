// The accounts on the local PDS. They only exist on this Mac, so their handles and
// password are written here. Each account's DID is made from a key derived from its
// handle, so a handle keeps its DID even when the network's data is deleted.
import { createHash } from 'node:crypto'

import { Secp256k1Keypair } from '@atproto/crypto'
import { createServiceJwt } from '@atproto/xrpc-server'
import * as plc from '@did-plc/lib'

import { xrpc, XrpcError } from './xrpc.ts'

/** Every account's password */
export const PASSWORD = 'hunter2'

/** Holds the lexicons in `lexicons/`, which the PDS reads instead of looking them up */
export const LEXICON_ACCOUNT = 'lexicons.test'

/** The throwaway account that dev builds sign in to */
export const DEV_ACCOUNT = 'alice.test'

export interface Session {
  did: string
  accessJwt: string
}

/** Where an account is made: the PDS, its own DID, and the PLC that records DIDs. */
export interface Host {
  pdsUrl: string
  pdsDid: string
  plcUrl: string
}

/** An account's DID, the key it's made from, and the operation that makes it. */
export async function identityFor(handle: string) {
  const seed = createHash('sha256')
    .update(`kitchensink local pds ${handle}`)
    .digest('hex')
  const key = await Secp256k1Keypair.import(seed)
  const op = await plc.signOperation(
    {
      type: 'plc_operation',
      rotationKeys: [key.did()],
      verificationMethods: { atproto: key.did() },
      alsoKnownAs: [`at://${handle}`],
      services: {},
      prev: null,
    },
    key
  )
  return { did: await plc.didForCreateOp(op), key, op }
}

/** Makes an account unless it's there already. Returns whether it made one. */
export async function ensureAccount(host: Host, handle: string) {
  const { did, key, op } = await identityFor(handle)
  if (await exists(host.pdsUrl, did)) return false

  // Make the DID ourselves, then the account on it, as dev-env does for its own accounts
  const plcClient = new plc.Client(host.plcUrl)
  if (!(await plcClient.getLastOp(did).catch(() => null))) {
    await plcClient.sendOperation(did, op)
  }
  const token = await createServiceJwt({
    iss: did,
    aud: host.pdsDid,
    lxm: 'com.atproto.server.createAccount',
    keypair: key,
  })
  const session = await xrpc<Session>(
    host.pdsUrl,
    'com.atproto.server.createAccount',
    {
      token,
      body: {
        did,
        handle,
        password: PASSWORD,
        email: `${handle.split('.')[0]}@example.com`,
      },
    }
  )

  // Then hand the DID over to the PDS, as moving an account to it would
  const auth = { token: session.accessJwt }
  const credentials = await xrpc<{
    rotationKeys: string[]
    alsoKnownAs: string[]
    verificationMethods: Record<string, string>
    services: Record<string, { type: string; endpoint: string }>
  }>(host.pdsUrl, 'com.atproto.identity.getRecommendedDidCredentials', auth)
  const operation = await plc.createUpdateOp(op, key, unsigned => ({
    ...unsigned,
    ...credentials,
  }))
  await xrpc(host.pdsUrl, 'com.atproto.identity.submitPlcOperation', {
    ...auth,
    body: { operation },
  })
  await xrpc(host.pdsUrl, 'com.atproto.server.activateAccount', {
    ...auth,
    post: true,
  })
  return true
}

async function exists(pdsUrl: string, did: string) {
  try {
    await xrpc(pdsUrl, 'com.atproto.repo.describeRepo', {
      query: { repo: did },
    })
    return true
  } catch (error) {
    const missing = error instanceof XrpcError && error.error === 'RepoNotFound'
    if (missing) return false
    throw error
  }
}

/** A session with the account's password, which reaches spaces as OAuth does. */
export function signIn(pdsUrl: string, handle: string) {
  return xrpc<Session>(pdsUrl, 'com.atproto.server.createSession', {
    body: { identifier: handle, password: PASSWORD },
  })
}
