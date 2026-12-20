// `bun run app`: lets coding agents see and drive the running dev app. See
// docs/developer/agent-tooling.md.
import { runCli } from '../lib/cli'
import { app } from './commands/app'
import { general } from './commands/general'

await runCli('bun run app', [...general, ...app])
