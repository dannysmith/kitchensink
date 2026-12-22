// `bun run lexicons`: checks the lexicons and the test dishes, and publishes the
// lexicons. See docs/developer/lexicons.md.
import { resolveTxt } from 'node:dns/promises'
import { readdirSync } from 'node:fs'
import path from 'node:path'

import { $ } from 'bun'

const ROOT = path.join(import.meta.dir, '..')
const TEST_DISHES = 'fixtures/dish'
/** The account that publishes them */
const PUBLISHER = {
  handle: 'danny.is',
  did: 'did:plc:aes3lokiqtv63fk62nwnjeuf',
}
/** The DNS record that says which account publishes `is.danny.kitchensink.*` */
const LEXICON_DNS = '_lexicon.kitchensink.danny.is'
/** Where the publisher's app password is kept in the Keychain */
const PASSWORD = { service: 'kitchensink', name: 'lexicon-publisher' }

class Stop extends Error {}

/** Runs a goat command where its output can be seen. */
async function goat(...args: string[]) {
  await $`goat ${args}`.cwd(ROOT)
}

/** Lints the lexicons, and checks each test dish against them with goat. */
async function check() {
  await goat('lex', 'lint')
  const wrong: string[] = []
  let count = 0
  for (const [folder, valid] of [
    ['valid', true],
    ['invalid', false],
  ] as const) {
    for (const file of readdirSync(path.join(ROOT, TEST_DISHES, folder))) {
      const dish = path.join(TEST_DISHES, folder, file)
      const result = await $`goat lex validate --catalog lexicons ${dish}`
        .cwd(ROOT)
        .quiet()
        .nothrow()
      count++
      if ((result.exitCode === 0) !== valid) {
        const said = `${result.stdout}${result.stderr}`
          .replace(/^loading catalog directory.*\n/m, '')
          .trim()
        wrong.push(`${dish}: ${said}`)
      }
    }
  }
  if (wrong.length) {
    throw new Stop(
      `goat disagrees with these test dishes:\n${wrong.join('\n')}`
    )
  }
  console.log(`goat agrees with all ${count} test dishes`)
}

/** Stops unless the DNS record points at the publisher, which goat needs to publish. */
async function checkDns() {
  const want = `did=${PUBLISHER.did}`
  const records = await resolveTxt(LEXICON_DNS).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOTFOUND' || error.code === 'ENODATA') return []
      throw new Stop(`Couldn't look up ${LEXICON_DNS}: ${error.message}`)
    }
  )
  if (!records.some(parts => parts.join('') === want)) {
    throw new Stop(`${LEXICON_DNS} needs a TXT record whose value is ${want}`)
  }
}

/** Publishes new and changed lexicons from the publisher's account. */
async function publish() {
  await check()
  await checkDns()
  await goat('lex', 'breaking')
  const password = await Bun.secrets.get(PASSWORD)
  if (!password) {
    throw new Stop(
      `There's no app password for ${PUBLISHER.handle} in the Keychain. Make one in ` +
        `Bluesky's settings, then add it with this, which asks for it:\n` +
        `  security add-generic-password -s ${PASSWORD.service} -a ${PASSWORD.name} -w`
    )
  }
  // goat's login would save the password as plain text, so it's given to each command
  const env = {
    ...process.env,
    GOAT_USERNAME: PUBLISHER.did,
    GOAT_PASSWORD: password,
  }
  await $`goat lex publish --update`.cwd(ROOT).env(env)
  await goat('lex', 'status')
}

const commands: Record<string, () => Promise<void>> = { check, publish }
const run = commands[process.argv[2] ?? '']

try {
  if (!run) throw new Stop('Usage: bun run lexicons check|publish')
  if (!Bun.which('goat')) throw new Stop('This needs goat: brew install goat')
  await run()
} catch (error) {
  if (error instanceof Stop) console.error(error.message)
  // A goat command that failed has already said why
  else if (!(error instanceof $.ShellError)) throw error
  process.exit(1)
}
