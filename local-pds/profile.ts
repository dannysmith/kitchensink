// Gives an account a public profile, with a name and a picture, as most real accounts
// have. A product shows them once it's signed in.
import { crc32, deflateSync } from 'node:zlib'

import type { Session } from './accounts.ts'
import { xrpc } from './xrpc.ts'

interface Blob {
  blob: { ref: { $link: string }; mimeType: string; size: number }
}

/** Writes the profile, which replaces whatever it had. */
export async function setProfile(
  pdsUrl: string,
  session: Session,
  displayName: string,
  colour: [number, number, number]
) {
  const auth = { Authorization: `Bearer ${session.accessJwt}` }
  const upload = await fetch(
    new URL('/xrpc/com.atproto.repo.uploadBlob', pdsUrl),
    {
      method: 'POST',
      headers: { ...auth, 'content-type': 'image/png' },
      body: picture(colour),
    }
  )
  if (!upload.ok) throw new Error(`The picture wasn't taken: ${upload.status}`)
  const { blob } = (await upload.json()) as Blob
  await xrpc(pdsUrl, 'com.atproto.repo.putRecord', {
    token: session.accessJwt,
    body: {
      repo: session.did,
      collection: 'app.bsky.actor.profile',
      rkey: 'self',
      record: {
        $type: 'app.bsky.actor.profile',
        displayName,
        avatar: { $type: 'blob', ...blob },
      },
    },
  })
}

/** A PNG of one colour, 96 pixels square. A picture is shown in a circle. */
function picture([red, green, blue]: [number, number, number]) {
  const size = 96
  // Each row starts with the byte that says it's unfiltered
  const row = Buffer.from([
    0,
    ...Array.from({ length: size }, () => [red, green, blue]).flat(),
  ])
  const pixels = Buffer.concat(Array.from({ length: size }, () => row))
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  // Eight bits a channel, in colour, compressed, unfiltered, not interlaced
  header.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function chunk(type: string, data: Buffer) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const typed = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const check = Buffer.alloc(4)
  check.writeUInt32BE(crc32(typed))
  return Buffer.concat([length, typed, check])
}
