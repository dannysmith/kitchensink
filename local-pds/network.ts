// The local network: a PLC, which records DIDs, and Bluesky's reference PDS, both in
// this process. What they keep is in the data folder, so it survives a restart.
import { randomBytes } from 'node:crypto'
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { envToCfg, envToSecrets, PDS } from '@atproto/pds'
import { Database, PlcServer } from '@did-plc/server'

import {
  DEV_ACCOUNT,
  ensureAccount,
  identityFor,
  LEXICON_ACCOUNT,
  signIn,
} from './accounts.ts'
import { loadSampleDishes } from './dishes.ts'
import { loadLexicons } from './lexicons.ts'
import { setProfile } from './profile.ts'
import { startSignInHelper } from './sign-in.ts'

export interface Options {
  dataDir: string
  plcPort: number
  pdsPort: number
  signInPort: number
}

/** Where it is when `bun run local-pds` starts it. Every product's dev build looks here. */
export const DEFAULTS: Options = {
  dataDir: path.join(import.meta.dirname, '.data'),
  plcPort: 2582,
  pdsPort: 2583,
  signInPort: 2584,
}

export type LocalPds = Awaited<ReturnType<typeof startLocalPds>>

/** Starts the network, and makes whatever accounts and data it doesn't have yet. */
export async function startLocalPds(options: Options) {
  const { dataDir, plcPort, pdsPort, signInPort } = options
  await mkdir(path.join(dataDir, 'pds', 'blobs'), { recursive: true })
  const plcUrl = `http://localhost:${plcPort}`
  const pdsUrl = `http://localhost:${pdsPort}`

  const plc = await startPlc(path.join(dataDir, 'plc.jsonl'), plcPort)
  const secrets = await secretsIn(path.join(dataDir, 'secrets.json'))
  const lexiconAccount = await identityFor(LEXICON_ACCOUNT)
  const env = {
    serviceName: 'Kitchen Sink local PDS',
    // With "localhost" it serves http, and its own DID is did:web:localhost
    hostname: 'localhost',
    port: pdsPort,
    devMode: true,
    dataDirectory: path.join(dataDir, 'pds'),
    blobstoreDiskLocation: path.join(dataDir, 'pds', 'blobs'),
    didPlcUrl: plcUrl,
    serviceHandleDomains: ['.test'],
    inviteRequired: false,
    // Every lexicon is read from this account instead of looked up through DNS
    lexiconDidAuthority: lexiconAccount.did,
    ...secrets,
  }
  const pds = await PDS.create(envToCfg(env), envToSecrets(env))
  await pds.start()
  const host = { pdsUrl, pdsDid: pds.ctx.cfg.service.did, plcUrl }

  await ensureAccount(host, LEXICON_ACCOUNT)
  const lexicons = await loadLexicons(
    pdsUrl,
    await signIn(pdsUrl, LEXICON_ACCOUNT)
  )
  const madeDevAccount = await ensureAccount(host, DEV_ACCOUNT)
  const dev = await signIn(pdsUrl, DEV_ACCOUNT)
  if (madeDevAccount) await loadSampleDishes(pdsUrl, dev)
  await setProfile(pdsUrl, dev, 'Alice', [222, 120, 76])
  const helper = await startSignInHelper(signInPort, pdsUrl)

  return {
    pdsUrl,
    plcUrl,
    signInUrl: `http://localhost:${signInPort}/sign-in`,
    lexicons,
    async close() {
      await new Promise(resolve => helper.close(resolve))
      await pds.destroy()
      await plc.destroy()
    },
  }
}

/**
 * Bluesky's PLC keeps its operations in Postgres, or in memory. This uses memory, writes
 * each operation it accepts to a file, and reads the file back in when it starts.
 */
async function startPlc(log: string, port: number) {
  const db = Database.mock()
  const kept = await readFile(log, 'utf8').catch(() => '')
  for (const line of kept.split('\n').filter(Boolean)) {
    const { did, op } = JSON.parse(line)
    await db.validateAndAddOp(did, op)
  }
  const add = db.validateAndAddOp.bind(db)
  db.validateAndAddOp = async (did, op) => {
    await add(did, op)
    await appendFile(log, `${JSON.stringify({ did, op })}\n`)
  }
  const plc = PlcServer.create({ db, port })
  await plc.start()
  return plc
}

/** The PDS's secrets, made the first time it starts and kept with its data. */
async function secretsIn(file: string) {
  const kept = await readFile(file, 'utf8').catch(() => undefined)
  if (kept) return JSON.parse(kept) as Record<string, string>
  const secret = () => randomBytes(32).toString('hex')
  const secrets = {
    jwtSecret: secret(),
    dpopSecret: secret(),
    adminPassword: secret(),
    // Signs changes to the DIDs of the accounts it holds
    plcRotationKeyK256PrivateKeyHex: secret(),
  }
  await writeFile(file, JSON.stringify(secrets, null, 2))
  return secrets
}
