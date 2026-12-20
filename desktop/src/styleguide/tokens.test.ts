import { expect, it } from 'vitest'

import theme from '@/styles/theme.css?raw'

import { parseTokens, TOKEN_GROUPS } from './tokens'

it('reads groups, notes and values, and stops at the first media query', () => {
  expect(
    parseTokens(`
      :root {
        color-scheme: light dark;
        /*** Greys ***/
        /* A line
           between things */
        --border: color-mix(
          in oklab,
          var(--foreground) 10%
        );
        --muted: var(--border);
      }
      @media (prefers-contrast: more) { :root { --border: black; } }
    `)
  ).toEqual([
    {
      title: 'Greys',
      tokens: [
        {
          name: 'border',
          value: 'color-mix(in oklab, var(--foreground) 10%)',
          note: 'A line between things',
        },
        { name: 'muted', value: 'var(--border)', note: '' },
      ],
    },
  ])
})

it('has a Tailwind name for every colour', () => {
  const colours = TOKEN_GROUPS.filter(({ title }) =>
    /colours|Status|Raised|Pairs/.test(title)
  ).flatMap(({ tokens }) => tokens.map(({ name }) => name))

  expect(colours).not.toHaveLength(0)
  for (const name of colours) {
    expect(theme).toContain(`--color-${name}: var(--${name});`)
  }
})
