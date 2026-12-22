// Signs a dev build in without a browser. A dev build sends here the page it would open
// in the browser, and this does what a person would there: signs in as the account,
// approves, and follows the redirect back to the app. The app's own OAuth code does all
// the rest, as it does in a release build.
//
// It acts as a browser towards the PDS's sign-in page and that page's API, so upgrading
// the PDS can break it. Its test signs in through it.
import http from 'node:http'

import { PASSWORD } from './accounts.ts'

/** Where the PDS's sign-in page sends its API calls */
const API = '/@atproto/oauth-provider/~api'

interface Reply {
  status: number
  headers: http.IncomingHttpHeaders
  body: string
}

/**
 * Starts the helper. A dev build POSTs `{ url, handle }` to `/sign-in`, where `url` is the
 * authorisation page it would open. The answer comes once the app has had its redirect.
 */
export async function startSignInHelper(port: number, pdsUrl: string) {
  const server = http.createServer(async (request, response) => {
    const answer = (status: number, body: object) =>
      response
        .writeHead(status, { 'content-type': 'application/json' })
        .end(JSON.stringify(body))
    if (request.method !== 'POST' || request.url !== '/sign-in') {
      return answer(404, { error: 'POST /sign-in with { url, handle }' })
    }
    try {
      const { url, handle } = JSON.parse(await readAll(request)) as {
        url?: string
        handle?: string
      }
      if (!url || !handle)
        return answer(400, { error: 'It needs url and handle' })
      await signIn(pdsUrl, new URL(url), handle)
      answer(200, {})
    } catch (error) {
      answer(502, {
        error: error instanceof Error ? error.message : String(error),
      })
    }
  })
  await new Promise<void>(resolve => server.listen(port, 'localhost', resolve))
  return server
}

async function signIn(pdsUrl: string, page: URL, handle: string) {
  const issuer = new URL(pdsUrl).origin
  if (page.origin !== issuer || page.pathname !== '/oauth/authorize') {
    throw new Error(`${page.href} isn't this PDS's authorisation page`)
  }

  // Node's fetch sets its own Sec-Fetch headers, which the page checks, so this uses http
  const cookies = new Map<string, string>()
  const send = async (
    method: string,
    url: string,
    headers: http.OutgoingHttpHeaders,
    body?: object
  ) => {
    const reply = await request(
      method,
      url,
      {
        'user-agent': 'Mozilla/5.0 (Kitchen Sink local PDS)',
        cookie: [...cookies]
          .map(([name, value]) => `${name}=${value}`)
          .join('; '),
        ...headers,
      },
      body
    )
    for (const cookie of reply.headers['set-cookie'] ?? []) {
      const [pair = ''] = cookie.split(';')
      const equals = pair.indexOf('=')
      cookies.set(pair.slice(0, equals), pair.slice(equals + 1))
    }
    return reply
  }
  const api = async (endpoint: string, body: object) => {
    const reply = await send(
      'POST',
      `${issuer}${API}${endpoint}`,
      {
        'content-type': 'application/json',
        'x-csrf-token': cookies.get('csrf-token') ?? '',
        'sec-fetch-mode': 'same-origin',
        'sec-fetch-site': 'same-origin',
        origin: issuer,
        referer: page.href,
      },
      body
    )
    const json = JSON.parse(reply.body) as Record<string, unknown>
    if (reply.status !== 200) {
      throw new Error(`${endpoint}: ${json.error_description ?? reply.body}`)
    }
    return json
  }

  // Open the page, sign in, and approve
  const opened = await send('GET', page.href, {
    accept: 'text/html',
    'sec-fetch-mode': 'navigate',
    'sec-fetch-dest': 'document',
    'sec-fetch-site': 'none',
  })
  if (opened.status !== 200) {
    throw new Error(
      `The authorisation page answered ${opened.status}: ${opened.body}`
    )
  }
  const signedIn = await api('/sign-in', {
    locale: 'en',
    identifier: handle,
    password: PASSWORD,
    // Approving needs the sign-in remembered on this "device", which is only this call
    remember: true,
  })
  const { did } = signedIn.account as { did: string }
  const { url } = (await api('/consent', { did })) as { url: string }

  // Follow the PDS's redirect, which sends the browser back to the app
  const redirect = await send('GET', url, {
    accept: 'text/html',
    'sec-fetch-mode': 'navigate',
    'sec-fetch-dest': 'document',
    'sec-fetch-site': 'same-origin',
    origin: issuer,
    referer: page.href,
  })
  const app = new URL(redirect.headers.location ?? '', issuer)
  if (!['127.0.0.1', '[::1]'].includes(app.hostname)) {
    throw new Error(
      `The PDS sent the browser to ${app.href}, not back to the app`
    )
  }
  const delivered = await fetch(app)
  if (!delivered.ok) {
    throw new Error(`The app answered its redirect with ${delivered.status}`)
  }
}

function request(
  method: string,
  url: string,
  headers: http.OutgoingHttpHeaders,
  body?: object
) {
  return new Promise<Reply>((resolve, reject) => {
    const sent = http.request(url, { method, headers }, reply => {
      let text = ''
      reply.setEncoding('utf8')
      reply.on('data', (chunk: string) => (text += chunk))
      reply.on('end', () =>
        resolve({
          status: reply.statusCode ?? 0,
          headers: reply.headers,
          body: text,
        })
      )
    })
    sent.on('error', reject)
    sent.end(body === undefined ? undefined : JSON.stringify(body))
  })
}

async function readAll(stream: http.IncomingMessage) {
  let text = ''
  for await (const chunk of stream) text += chunk
  return text
}
