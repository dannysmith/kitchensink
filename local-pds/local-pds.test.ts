// Starts a local PDS in a folder of its own, on free ports, and checks what dev builds
// and agents rely on. It never touches the one `bun run local-pds` starts.
import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import http from 'node:http'
import net from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'

import {
  DEV_ACCOUNT,
  identityFor,
  LEXICON_ACCOUNT,
  signIn,
} from './accounts.ts'
import { loadSampleDishes, SAMPLE_DISHES, spaceOf } from './dishes.ts'
import { type LocalPds, type Options, startLocalPds } from './network.ts'
import { xrpc } from './xrpc.ts'

let options: Options
let pds: LocalPds

before(async () => {
  options = {
    dataDir: await mkdtemp(path.join(tmpdir(), 'local-pds-')),
    plcPort: await freePort(),
    pdsPort: await freePort(),
    helperPort: await freePort(),
  }
  pds = await startLocalPds(options)
})

after(async () => {
  await pds.close()
  await rm(options.dataDir, { recursive: true, force: true })
})

const SAMPLE = SAMPLE_DISHES.map(dish => dish.text).sort()

test('the dev account starts with the sample dishes', async () => {
  const session = await signIn(pds.pdsUrl, DEV_ACCOUNT)
  assert.equal(session.did, (await identityFor(DEV_ACCOUNT)).did)
  assert.deepEqual(await dishes(), SAMPLE)
})

test('the dev account has a profile, with a picture', async () => {
  const { did } = await identityFor(DEV_ACCOUNT)
  const { value } = await xrpc<{
    value: { displayName: string; avatar: { ref: { $link: string } } }
  }>(pds.pdsUrl, 'com.atproto.repo.getRecord', {
    query: { repo: did, collection: 'app.bsky.actor.profile', rkey: 'self' },
  })
  assert.equal(value.displayName, 'Alice')
  const picture = await fetch(
    `${pds.pdsUrl}/xrpc/com.atproto.sync.getBlob?did=${did}&cid=${value.avatar.ref.$link}`
  )
  assert.equal(picture.headers.get('content-type'), 'image/png')
})

test('the lexicons are in the lexicon account', async () => {
  const { did } = await identityFor(LEXICON_ACCOUNT)
  const { value } = await xrpc<{
    value: { defs: { main: { title: string } } }
  }>(pds.pdsUrl, 'com.atproto.repo.getRecord', {
    query: {
      repo: did,
      collection: 'com.atproto.lexicon.schema',
      rkey: 'is.danny.kitchensink.sink',
    },
  })
  assert.equal(value.defs.main.title, 'Kitchen Sink')
})

test('the helper signs a dev build in', async () => {
  const app = await appListening()
  const redirectUri = `http://127.0.0.1:${app.port}/oauth/callback`
  // The space is asked for by name, so this also needs the PDS to read the lexicons
  const scope = 'atproto space:is.danny.kitchensink.sink?manage=create'
  const clientId = `http://localhost?${new URLSearchParams({
    redirect_uri: 'http://127.0.0.1/oauth/callback',
    scope,
  })}`
  const server = (await fetch(
    `${pds.pdsUrl}/.well-known/oauth-authorization-server`
  ).then(response => response.json())) as {
    issuer: string
    authorization_endpoint: string
    pushed_authorization_request_endpoint: string
  }
  const state = randomBytes(8).toString('hex')
  const verifier = randomBytes(32).toString('base64url')
  const pushed = await fetch(server.pushed_authorization_request_endpoint, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: clientId,
      response_type: 'code',
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256',
      redirect_uri: redirectUri,
      scope,
      state,
      login_hint: DEV_ACCOUNT,
    }),
  })
  assert.equal(pushed.status, 201, await pushed.clone().text())
  const { request_uri } = (await pushed.json()) as { request_uri: string }

  const url = `${server.authorization_endpoint}?${new URLSearchParams({
    client_id: clientId,
    request_uri,
  })}`
  const helped = await fetch(`${pds.helperUrl}/sign-in`, {
    method: 'POST',
    body: JSON.stringify({ url, handle: DEV_ACCOUNT }),
  })
  assert.equal(helped.status, 200, await helped.text())

  const redirect = await app.redirect
  assert.equal(redirect.get('error'), null, redirect.toString())
  assert.equal(redirect.get('state'), state)
  assert.equal(redirect.get('iss'), server.issuer)
  assert.ok(redirect.get('code'))
})

test('the helper suggests accounts as Bluesky does', async () => {
  const suggest = async (q: string) => {
    const response = await fetch(
      `${pds.helperUrl}/xrpc/app.bsky.actor.searchActorsTypeahead?q=${q}`
    )
    assert.equal(response.status, 200)
    return ((await response.json()) as { actors: Record<string, string>[] })
      .actors
  }

  const [alice, ...others] = await suggest('Ali')
  assert.deepEqual(others, [])
  assert.equal(alice?.did, (await identityFor(DEV_ACCOUNT)).did)
  assert.equal(alice?.handle, DEV_ACCOUNT)
  assert.equal(alice?.displayName, 'Alice')
  assert.match(alice?.avatar ?? '', /^data:image\/png;base64,/)

  // By name too, and an account with no profile has neither name nor picture
  assert.deepEqual(
    (await suggest('alice')).map(actor => actor.handle),
    [DEV_ACCOUNT]
  )
  assert.deepEqual(await suggest('lex'), [
    {
      did: (await identityFor(LEXICON_ACCOUNT)).did,
      handle: LEXICON_ACCOUNT,
    },
  ])
  assert.deepEqual(await suggest('nobody'), [])
  assert.deepEqual(await suggest(''), [])
})

test('a reset puts the sample dishes back', async () => {
  await addDish('Not one of the sample')
  await loadSampleDishes(pds.pdsUrl, await signIn(pds.pdsUrl, DEV_ACCOUNT))
  assert.deepEqual(await dishes(), SAMPLE)
})

test('it keeps everything when it restarts', async () => {
  await addDish('Still here')
  await pds.close()
  pds = await startLocalPds(options)
  assert.deepEqual(await dishes(), [...SAMPLE, 'Still here'].sort())
})

async function dishes() {
  const session = await signIn(pds.pdsUrl, DEV_ACCOUNT)
  const { records } = await xrpc<{ records: { value: { text: string } }[] }>(
    pds.pdsUrl,
    'com.atproto.space.listRecords',
    {
      token: session.accessJwt,
      query: {
        space: spaceOf(session.did),
        repo: session.did,
        collection: 'is.danny.kitchensink.dish',
      },
    }
  )
  return records.map(record => record.value.text).sort()
}

async function addDish(text: string) {
  const session = await signIn(pds.pdsUrl, DEV_ACCOUNT)
  await xrpc(pds.pdsUrl, 'com.atproto.space.createRecord', {
    token: session.accessJwt,
    body: {
      space: spaceOf(session.did),
      repo: session.did,
      collection: 'is.danny.kitchensink.dish',
      record: {
        $type: 'is.danny.kitchensink.dish',
        text,
        createdAt: new Date().toISOString(),
      },
    },
  })
}

/** Stands in for the app's loopback listener: answers one redirect, and says what it had. */
async function appListening() {
  let received: (query: URLSearchParams) => void = () => {}
  const redirect = new Promise<URLSearchParams>(resolve => (received = resolve))
  const server = http.createServer((request, response) => {
    response.end('Signed in')
    server.close()
    received(new URL(request.url ?? '', 'http://127.0.0.1').searchParams)
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  return { port: (server.address() as net.AddressInfo).port, redirect }
}

async function freePort() {
  const server = net.createServer()
  await new Promise<void>(resolve => server.listen(0, 'localhost', resolve))
  const { port } = server.address() as net.AddressInfo
  await new Promise(resolve => server.close(resolve))
  return port
}
