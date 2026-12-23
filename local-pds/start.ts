// `bun run local-pds`: starts the local PDS, and keeps it running until it's stopped.
// See docs/developer/local-pds.md.
import path from 'node:path'

import {
  DEV_ACCOUNT,
  identityFor,
  LEXICON_ACCOUNT,
  PASSWORD,
} from './accounts.ts'
import { DEFAULTS, startLocalPds } from './network.ts'

const pds = await startLocalPds(DEFAULTS)
const dev = await identityFor(DEV_ACCOUNT)

console.log(`The local PDS is running.

  PDS        ${pds.pdsUrl}
  PLC        ${pds.plcUrl}
  Helper     ${pds.helperUrl}, which signs dev builds in and suggests accounts
  Accounts   ${DEV_ACCOUNT} (${dev.did}) and ${LEXICON_ACCOUNT}, password ${PASSWORD}
  Lexicons   ${pds.lexicons.join(', ')}
  Data       ${path.relative(path.join(import.meta.dirname, '..'), DEFAULTS.dataDir)}

Stop it with Ctrl-C.`)

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    await pds.close()
    process.exit(0)
  })
}
