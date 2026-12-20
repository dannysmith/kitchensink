import { isColour, TOKEN_GROUPS } from './tokens'

// Written out in full, because Tailwind only finds whole class names
const SIZES = ['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']
const RADII = ['rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl']
const SHADOWS = ['shadow-xs', 'shadow-sm', 'shadow-md', 'shadow-lg']

/** The tokens that aren't colours, and what Tailwind makes from them. */
export function TypeAndShape() {
  const tokens = TOKEN_GROUPS.flatMap(group => group.tokens).filter(
    token => !isColour(token)
  )

  return (
    <div className="grid grid-cols-2 gap-8">
      <div className="space-y-6">
        <div className="space-y-1">
          {SIZES.map(size => (
            <p key={size} className={size}>
              {size}: wash up, dry up, put away
            </p>
          ))}
          <p className="font-mono text-sm">font-mono: wash up, dry up</p>
        </div>
        <div className="space-y-1 text-sm">
          <p>The usual text colour</p>
          <p className="text-muted-foreground">text-muted-foreground</p>
          <p className="text-destructive">text-destructive</p>
          <p className="text-warning">text-warning</p>
          <p className="text-success">text-success</p>
          <p>
            <a href="?section=type" className="text-active underline">
              A link, in text-active
            </a>
          </p>
        </div>
        <div className="grid grid-cols-4 gap-4 text-xs">
          {[...RADII, ...SHADOWS].map(name => (
            <div
              key={name}
              className={`grid h-16 place-items-center border bg-card ${name}`}
            >
              {name}
            </div>
          ))}
        </div>
      </div>
      <dl className="space-y-3 text-xs">
        {tokens.map(({ name, value, note }) => (
          <div key={name}>
            <dt className="font-mono select-text">{name}</dt>
            <dd>{value}</dd>
            <dd className="text-muted-foreground">{note}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
