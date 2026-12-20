// This app's own commands: shortcuts to what an agent working on it often needs.
// Anything that would work in any app belongs in `general.ts`.
import { CliError, type Group } from '../../lib/cli'
import { callPage } from '../bridge'
import { changes } from './general'

export const app: Group[] = [
  {
    title: 'This app',
    commands: [
      changes({
        usage: 'sidebars <which>',
        help: 'Show only these sidebars: both, left, right or none',
        async run([which = '']) {
          if (!['both', 'left', 'right', 'none'].includes(which)) {
            throw new CliError('Which sidebars? both, left, right or none')
          }
          const shown = (side: string) => which === side || which === 'both'
          await callPage('showSidebars', shown('left'), shown('right'))
          console.log(`Showing ${which}`)
        },
      }),
    ],
  },
]
