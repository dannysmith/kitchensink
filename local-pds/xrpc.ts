// Just enough of an XRPC client to set up the local PDS: make its accounts and load its
// data. Products use their own atproto libraries.

export interface Call {
  token?: string
  /** Sent as JSON */
  body?: unknown
  /** For a procedure that takes no body */
  post?: boolean
  query?: Record<string, string>
}

/** What the PDS answered when a call failed. */
export class XrpcError extends Error {
  /** The lexicon's name for the error, such as `SpaceAlreadyExists` */
  readonly error: string | undefined

  constructor(method: string, error: string | undefined, message: string) {
    super(`${method} failed: ${error ?? ''} ${message}`.trim())
    this.error = error
  }
}

export async function xrpc<T = unknown>(
  pdsUrl: string,
  method: string,
  { token, body, post, query = {} }: Call = {}
): Promise<T> {
  const url = new URL(`/xrpc/${method}`, pdsUrl)
  for (const [name, value] of Object.entries(query)) {
    url.searchParams.set(name, value)
  }
  const response = await fetch(url, {
    method: body === undefined && !post ? 'GET' : 'POST',
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  // Some calls answer with nothing
  const json = (await response.json().catch(() => ({}))) as {
    error?: string
    message?: string
  }
  if (!response.ok) {
    throw new XrpcError(method, json.error, json.message ?? response.statusText)
  }
  return json as T
}
