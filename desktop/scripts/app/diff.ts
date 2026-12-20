// Compares screenshots pixel by pixel, to check a change against earlier ones
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'

import { CliError } from '../lib/cli'

type Bounds = { x: number; y: number; width: number; height: number }

export type ImageDiff =
  | { status: 'same' }
  | { status: 'size'; a: string; b: string }
  | {
      status: 'differ'
      pixels: number
      total: number
      bounds: Bounds
      image: Buffer
    }

const DIFF_COLOR: [number, number, number] = [255, 0, 0]

/**
 * Compares two PNGs pixel for pixel. Repeat snapshots of an unchanged page are
 * identical, so any changed pixel counts. When they differ, `image` is a PNG
 * of `b` faded out with the changed pixels in red.
 */
export function diffPngs(a: Buffer, b: Buffer): ImageDiff {
  const imgA = PNG.sync.read(a)
  const imgB = PNG.sync.read(b)
  if (imgA.width !== imgB.width || imgA.height !== imgB.height) {
    return {
      status: 'size',
      a: `${imgA.width}x${imgA.height}`,
      b: `${imgB.width}x${imgB.height}`,
    }
  }
  const { width, height } = imgA
  const out = new PNG({ width, height })
  const pixels = pixelmatch(imgA.data, imgB.data, out.data, width, height, {
    threshold: 0,
    includeAA: true,
    diffColor: DIFF_COLOR,
  })
  if (pixels === 0) return { status: 'same' }
  return {
    status: 'differ',
    pixels,
    total: width * height,
    bounds: diffBounds(out.data, width, height),
    image: PNG.sync.write(out),
  }
}

/**
 * The box around the changed pixels in a pixelmatch diff. The rest of the diff
 * is greyscale, so pure red only appears where pixels changed.
 */
function diffBounds(data: Uint8Array, width: number, height: number): Bounds {
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      if (
        data[i] === DIFF_COLOR[0] &&
        data[i + 1] === DIFF_COLOR[1] &&
        data[i + 2] === DIFF_COLOR[2]
      ) {
        minX = Math.min(minX, x)
        maxX = Math.max(maxX, x)
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
    }
  }
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }
}

/** A shot's name without the time it was taken, so it can be matched with another. */
export function shotKey(file: string): string | null {
  return /^(.+)-\d{8}-\d{6}\.png$/.exec(path.basename(file))?.[1] ?? null
}

/** The newest file for each key. The times in their names sort as text. */
export function latestShots(files: string[]): Map<string, string> {
  const latest = new Map<string, string>()
  for (const file of [...files].sort()) {
    const key = shotKey(file)
    if (key) latest.set(key, file)
  }
  return latest
}

/**
 * Compares two PNGs, or every shot in folder `a` with the newest shot of the same name
 * in folder `b`. Writes a picture of what changed to `out` for each pair that differs.
 */
export async function diffShots(
  a: string,
  b: string,
  out: string
): Promise<string> {
  const shotsInA = await readdir(a).catch(() => null)
  if (!shotsInA) {
    const name = shotKey(b) ?? path.basename(b, '.png')
    return diffFiles(name, a, b, out)
  }

  const inA = latestShots(shotsInA)
  if (!inA.size) throw new CliError(`There are no shots in ${a}`)
  const inB = latestShots(await readdir(b))
  const lines = []
  for (const [key, file] of inA) {
    const match = inB.get(key)
    lines.push(
      match
        ? await diffFiles(key, path.join(a, file), path.join(b, match), out)
        : `${key}: there's none in ${b}`
    )
  }
  return lines.join('\n')
}

async function diffFiles(name: string, a: string, b: string, out: string) {
  const diff = diffPngs(await readFile(a), await readFile(b))
  if (diff.status === 'same') return `${name}: same`
  if (diff.status === 'size') {
    return `${name}: different sizes, ${diff.a} and ${diff.b}`
  }
  const file = path.join(out, `${name}-diff.png`)
  await mkdir(out, { recursive: true })
  await writeFile(file, diff.image)
  const { x, y, width, height } = diff.bounds
  const percent = ((diff.pixels / diff.total) * 100).toFixed(2)
  return `${name}: ${diff.pixels} pixels differ (${percent}%), in ${width}x${height} at ${x},${y}\n  ${file}`
}
