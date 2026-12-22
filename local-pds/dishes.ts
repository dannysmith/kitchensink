// The sample dishes, which the dev account starts with and goes back to on a reset.
import type { Session } from './accounts.ts'
import { xrpc, XrpcError } from './xrpc.ts'

const SPACE_TYPE = 'is.danny.kitchensink.sink'
const COLLECTION = 'is.danny.kitchensink.dish'

/** In the order they were dropped in */
export const SAMPLE_DISHES = [
  { text: 'Ring the plumber', via: 'desktop' },
  { text: 'The blue mug', via: 'iphone', done: true },
  {
    text: "A line long enough that it has to be cut short wherever there isn't much room for it",
    via: 'cli',
  },
  { text: 'Two dinner plates', via: 'watch' },
  { text: 'Baking tray', via: 'mac', done: true },
]

/** The account's space, as a space reference. */
export const spaceOf = (did: string) => `at:space/${did}/${SPACE_TYPE}/self`

/** Empties the account's space, making it if it's missing, and puts the sample in it. */
export async function loadSampleDishes(pdsUrl: string, session: Session) {
  const auth = { token: session.accessJwt }
  const space = spaceOf(session.did)
  try {
    await xrpc(pdsUrl, 'com.atproto.space.createSpace', {
      ...auth,
      body: {
        spaceType: SPACE_TYPE,
        skey: 'self',
        policy: { $type: 'com.atproto.personalspace.policy' },
      },
    })
  } catch (error) {
    if (!(error instanceof XrpcError && error.error === 'SpaceAlreadyExists')) {
      throw error
    }
  }
  await xrpc(pdsUrl, 'com.atproto.space.clearRecords', {
    ...auth,
    body: { space, repo: session.did },
  })
  // An hour apart, the last an hour ago
  const hour = 60 * 60 * 1000
  for (const [index, dish] of SAMPLE_DISHES.entries()) {
    const age = (SAMPLE_DISHES.length - index) * hour
    await xrpc(pdsUrl, 'com.atproto.space.createRecord', {
      ...auth,
      body: {
        space,
        repo: session.did,
        collection: COLLECTION,
        record: {
          $type: COLLECTION,
          createdAt: new Date(Date.now() - age).toISOString(),
          ...dish,
        },
      },
    })
  }
}
