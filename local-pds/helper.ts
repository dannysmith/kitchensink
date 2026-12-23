// What a real network has that a PDS on its own doesn't, for dev builds: a person in a
// browser to sign them in, and Bluesky's AppView to suggest accounts as a handle is
// typed. It runs beside the PDS, on a port of its own.
import http from 'node:http'

import { signInOnPage } from './sign-in.ts'
import { searchActorsTypeahead } from './suggestions.ts'

/**
 * Starts the helper.
 *
 * - `POST /sign-in` with `{ url, handle }`, where `url` is the authorisation page a dev
 *   build would open, signs it in. The answer comes once the app has had its redirect.
 * - `GET /xrpc/app.bsky.actor.searchActorsTypeahead?q=` suggests the PDS's accounts.
 */
export async function startHelper(port: number, pdsUrl: string) {
  const server = http.createServer(async (request, response) => {
    const answer = (status: number, body: object) =>
      response
        .writeHead(status, { 'content-type': 'application/json' })
        .end(JSON.stringify(body))
    const url = new URL(request.url ?? '/', 'http://localhost')
    try {
      if (request.method === 'POST' && url.pathname === '/sign-in') {
        const { url: page, handle } = JSON.parse(await readAll(request)) as {
          url?: string
          handle?: string
        }
        if (!page || !handle) {
          return answer(400, { error: 'It needs url and handle' })
        }
        await signInOnPage(pdsUrl, new URL(page), handle)
        return answer(200, {})
      }
      if (
        request.method === 'GET' &&
        url.pathname === '/xrpc/app.bsky.actor.searchActorsTypeahead'
      ) {
        const q = url.searchParams.get('q') ?? ''
        const limit = Number(url.searchParams.get('limit') ?? 10)
        return answer(200, await searchActorsTypeahead(pdsUrl, q, limit))
      }
      answer(404, {
        error:
          'POST /sign-in with { url, handle }, or GET /xrpc/app.bsky.actor.searchActorsTypeahead?q=',
      })
    } catch (error) {
      answer(502, {
        error: error instanceof Error ? error.message : String(error),
      })
    }
  })
  await new Promise<void>(resolve => server.listen(port, 'localhost', resolve))
  return server
}

async function readAll(stream: http.IncomingMessage) {
  let text = ''
  for await (const chunk of stream) text += chunk
  return text
}
