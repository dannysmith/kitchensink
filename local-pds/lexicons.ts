// Writes the lexicons in `lexicons/`, at the top of the repo, into the lexicon account,
// which the PDS reads instead of looking lexicons up through DNS. So a sign-in can ask
// for the space type by name, and the consent screen shows its title, offline.
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

import type { Session } from './accounts.ts'
import { xrpc } from './xrpc.ts'

const LEXICONS = path.join(import.meta.dirname, '../lexicons')

/** Writes every lexicon, and returns their NSIDs. */
export async function loadLexicons(pdsUrl: string, session: Session) {
  const files = await readdir(LEXICONS, { recursive: true })
  const ids: string[] = []
  for (const file of files.filter(name => name.endsWith('.json'))) {
    const lexicon = JSON.parse(
      await readFile(path.join(LEXICONS, file), 'utf8')
    ) as { id: string }
    await xrpc(pdsUrl, 'com.atproto.repo.putRecord', {
      token: session.accessJwt,
      body: {
        repo: session.did,
        collection: 'com.atproto.lexicon.schema',
        rkey: lexicon.id,
        record: { $type: 'com.atproto.lexicon.schema', ...lexicon },
      },
    })
    ids.push(lexicon.id)
  }
  return ids
}
