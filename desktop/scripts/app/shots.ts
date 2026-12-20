import path from 'node:path'

import { call, callPage, windowInfo } from './bridge'

export interface ShotOptions {
  themes: string[]
  size?: [number, number] | undefined
  /** The folder they go in */
  out: string
}

/**
 * Takes a picture of the window in each theme, then puts its theme and size back.
 * Files are called `<name>-<theme>-<size>-<time>.png`, which `diff` relies on.
 */
export async function takeShots(
  name: string,
  { themes, size, out }: ShotOptions
) {
  const before = await windowInfo()
  const { themeSetting } = await callPage('describePage')
  const now = size ? await call('POST /window', { size }) : before
  // 20261220-021354, the same for every shot in a run
  const time = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace('T', '-')
    .slice(0, 15)

  await callPage('holdStill', true)
  try {
    for (const theme of themes) {
      await call('POST /window', { theme })
      await callPage('waitForTheme', theme)
      const file = path.resolve(
        out,
        `${name}-${theme}-${now.width}x${now.height}-${time}.png`
      )
      const { width, height } = await call('POST /snapshot', { path: file })
      console.log(`${file} (${width}x${height}px)`)
    }
  } finally {
    await callPage('holdStill', false)
    await call('POST /window', {
      theme: themeSetting,
      ...(size && { size: [before.width, before.height] }),
    })
  }
}
