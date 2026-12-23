// Stands in for Bluesky's AppView, which suggests accounts as a handle is typed into a
// sign-in form. A dev build asks here instead, so what's typed into it never leaves this
// Mac, and gets this PDS's own accounts in the same shape.
import { xrpc, XrpcError } from './xrpc.ts'

/** The parts of Bluesky's `app.bsky.actor.defs#profileViewBasic` a sign-in form shows */
interface Actor {
  did: string
  handle: string
  displayName?: string
  /** A data URL, so a product shows it without being allowed to load from the PDS */
  avatar?: string
}

interface Profile {
  displayName?: string
  avatar?: { ref: { $link: string }; mimeType: string }
}

/**
 * Answers `app.bsky.actor.searchActorsTypeahead`: the accounts whose handle or name
 * starts with `q`, ignoring case.
 */
export async function searchActorsTypeahead(
  pdsUrl: string,
  q: string,
  limit: number
) {
  const typed = q.trim().toLowerCase()
  if (!typed) return { actors: [] }
  const { repos } = await xrpc<{ repos: { did: string }[] }>(
    pdsUrl,
    'com.atproto.sync.listRepos'
  )
  const actors = await Promise.all(repos.map(({ did }) => actor(pdsUrl, did)))
  return {
    actors: actors
      .filter(
        ({ handle, displayName }) =>
          handle.startsWith(typed) ||
          displayName?.toLowerCase().startsWith(typed)
      )
      .slice(0, limit),
  }
}

async function actor(pdsUrl: string, did: string): Promise<Actor> {
  const { handle } = await xrpc<{ handle: string }>(
    pdsUrl,
    'com.atproto.repo.describeRepo',
    { query: { repo: did } }
  )
  const profile = await xrpc<{ value: Profile }>(
    pdsUrl,
    'com.atproto.repo.getRecord',
    { query: { repo: did, collection: 'app.bsky.actor.profile', rkey: 'self' } }
  ).then(
    (record): Profile => record.value,
    (error: unknown): Profile => {
      // An account needn't have a profile
      if (error instanceof XrpcError && error.error === 'RecordNotFound') {
        return {}
      }
      throw error
    }
  )
  return {
    did,
    handle,
    displayName: profile.displayName,
    avatar: profile.avatar && (await picture(pdsUrl, did, profile.avatar)),
  }
}

async function picture(
  pdsUrl: string,
  did: string,
  avatar: NonNullable<Profile['avatar']>
) {
  const url = new URL('/xrpc/com.atproto.sync.getBlob', pdsUrl)
  url.searchParams.set('did', did)
  url.searchParams.set('cid', avatar.ref.$link)
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`${did}'s picture couldn't be read: ${response.status}`)
  }
  const bytes = Buffer.from(await response.arrayBuffer())
  return `data:${avatar.mimeType};base64,${bytes.toString('base64')}`
}
