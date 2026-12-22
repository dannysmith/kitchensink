// `bun run local-pds:reset`: puts the dev account's dishes back to the sample set, while
// the local PDS runs. To reset everything, stop it and delete local-pds/.data.
import { DEV_ACCOUNT, signIn } from './accounts.ts'
import { loadSampleDishes, SAMPLE_DISHES } from './dishes.ts'
import { DEFAULTS } from './network.ts'

const pdsUrl = `http://localhost:${DEFAULTS.pdsPort}`

const session = await signIn(pdsUrl, DEV_ACCOUNT).catch((error: unknown) => {
  console.error(
    `Couldn't reach the local PDS at ${pdsUrl}. Start it with bun run local-pds.\n${error}`
  )
  process.exit(1)
})
await loadSampleDishes(pdsUrl, session)
console.log(
  `${DEV_ACCOUNT} has the ${SAMPLE_DISHES.length} sample dishes again`
)
