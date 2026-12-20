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

      {
        usage: 'dishes',
        help: "List what's in the sink",
        async run() {
          const dishes = await callPage('listDishes')
          if (!dishes.length) console.log('The sink is empty')
          for (const { id, text, done } of dishes) {
            console.log(`${id.padEnd(4)} ${done ? '[x]' : '[ ]'} ${text}`)
          }
        },
      },

      changes({
        usage: 'add-dish <text>',
        help: 'Drop a line of text into the sink',
        async run(words) {
          const { id } = await callPage('addDish', words.join(' '))
          console.log(`Added dish ${id}`)
        },
      }),

      changes({
        usage: 'quick-pane <show|hide>',
        help: 'Show or hide the quick pane. Act on it with --window=quick-pane',
        async run([which]) {
          if (which !== 'show' && which !== 'hide') {
            throw new CliError('Show or hide it?')
          }
          await callPage('showQuickPane', which === 'show')
          console.log(which === 'show' ? 'Showing it' : 'Hidden')
        },
      }),

      changes({
        usage: 'seed',
        help: 'Empty the sink and put the same five dishes in it, showing all\nof them with none selected',
        async run() {
          await callPage('seed')
          console.log('The sink has five dishes in it')
        },
      }),
    ],
  },
]
