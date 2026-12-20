import { isColour, TOKEN_GROUPS } from './tokens'

/** Every colour token, as a swatch. */
export function Colours() {
  const groups = TOKEN_GROUPS.map(group => ({
    ...group,
    tokens: group.tokens.filter(isColour),
  })).filter(group => group.tokens.length > 0)

  return groups.map(({ title, tokens }) => (
    <div key={title} className="space-y-2">
      <h2 className="text-xs font-medium">{title}</h2>
      <ul className="grid grid-cols-4 gap-x-4 gap-y-2">
        {tokens.map(({ name, note }) => (
          <li key={name} className="flex items-center gap-3">
            <span
              className="size-8 shrink-0 rounded-md border"
              style={{ background: `var(--${name})` }}
            />
            <span>
              <code className="block text-xs select-text">{name}</code>
              <span className="block text-xs text-muted-foreground">
                {note}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  ))
}
