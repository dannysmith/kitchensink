import css from '@/styles/tokens.css?raw'

export interface Token {
  name: string
  value: string
  /** What the comment above it says */
  note: string
}

interface TokenGroup {
  title: string
  tokens: Token[]
}

/** Reads the tokens out of `tokens.css`, as it's written, in its own groups. */
export function parseTokens(source: string): TokenGroup[] {
  const groups: TokenGroup[] = []
  let note = ''
  // What follows the first media query only changes tokens that are already there
  const [main = ''] = source.split('@media')
  const parts =
    /\/\*\*\* (?<title>.+?) \*\*\*\/|\/\* (?<note>.+?) \*\/|--(?<name>[\w-]+):\s*(?<value>[^;]+);/gs

  for (const { groups: part = {} } of main.matchAll(parts)) {
    if (part.title) {
      groups.push({ title: part.title, tokens: [] })
    } else if (part.name && part.value) {
      const value = tidy(part.value)
      groups.at(-1)?.tokens.push({ name: part.name, value, note })
    }
    note = part.note ? tidy(part.note) : ''
  }
  return groups
}

const tidy = (text: string) =>
  text.replace(/\s+/g, ' ').replace(/\( | \)/g, bracket => bracket.trim())

export const TOKEN_GROUPS = parseTokens(css)

/** Whether a token is a colour, going by what it comes to on the page. */
export function isColour({ name }: Token) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(
    `--${name}`
  )
  return CSS.supports('color', value)
}
