// This app's own commands: shortcuts to what an agent working on it often needs.
// Anything that would work in any app belongs in `general.ts`.
import type { Breakage } from '../../../src/lib/debug'
import { CliError, type Group } from '../../lib/cli'
import { callPage } from '../bridge'
import { changes } from './general'

const BREAKAGES: Breakage[] = [
  'panel',
  'window',
  'click',
  'promise',
  'rust',
  'toast',
  'panic',
]

export const app: Group[] = [
  {
    title: 'This app',
    commands: [
      changes({
        usage: 'break <what>',
        help: `Break it on purpose: ${BREAKAGES.join(', ')}`,
        async run([name]) {
          const what = BREAKAGES.find(breakage => breakage === name)
          if (!what) {
            throw new CliError(`Break what? ${BREAKAGES.join(', ')}`)
          }
          await callPage('breakSomething', what)
          console.log(`Did it: ${what}`)
        },
      }),
    ],
  },
]
