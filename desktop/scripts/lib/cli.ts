/** `--name=value` is a string, and a bare `--name` is `true`. */
export type Flags = Record<string, string | true>

export interface Command {
  /** The command and what it takes, such as `click <target>` */
  usage: string
  help: string
  /** Flags that take a value, and what each is for */
  options?: Record<string, string>
  /** Flags that don't */
  switches?: Record<string, string>
  run: (params: string[], flags: Flags) => Promise<void> | void
}

export interface Group {
  title: string
  /** Flags that every command in the group takes, and what to do with them first */
  options?: Record<string, string>
  setUp?: (flags: Flags) => void
  commands: Command[]
}

/** A problem with how a command was called, or one it ran into. Shown without a stack. */
export class CliError extends Error {}

const nameOf = (command: Command) => command.usage.split(' ')[0]!

/** Splits arguments into params and flags. */
export function parseArgs(args: string[]): { params: string[]; flags: Flags } {
  const params: string[] = []
  const flags: Flags = {}
  for (const arg of args) {
    const flag = /^--([^=]+)(?:=(.*))?$/s.exec(arg)
    if (flag) flags[flag[1]!] = flag[2] ?? true
    else params.push(arg)
  }
  return { params, flags }
}

/** A flag's value, if it was given. */
export function option(flags: Flags, name: string): string | undefined {
  const value = flags[name]
  return typeof value === 'string' ? value : undefined
}

/** Throws if a command was given a flag it doesn't take, or one without its value. */
export function checkFlags(command: Command, flags: Flags, shared = {}) {
  const { switches = {} } = command
  const options = { ...command.options, ...shared }
  for (const [name, value] of Object.entries(flags)) {
    if (!(name in options || name in switches)) {
      const takes = Object.keys({ ...options, ...switches })
      throw new CliError(
        `${nameOf(command)} doesn't take --${name}. ` +
          (takes.length
            ? `It takes ${takes.map(flag => `--${flag}`).join(', ')}`
            : 'It takes no flags')
      )
    }
    if (name in options && (value === true || value === '')) {
      throw new CliError(`--${name} needs a value: --${name}=…`)
    }
    if (name in switches && value !== true) {
      throw new CliError(`--${name} doesn't take a value`)
    }
  }
}

/** The help text, made from the commands. */
export function formatHelp(cli: string, groups: Group[]): string {
  const row = (left: string, right: string) =>
    right
      .split('\n')
      .map((line, i) => `  ${(i ? '' : left).padEnd(26)} ${line}`)
      .join('\n')

  const sections = groups.map(({ title, commands, options: shared = {} }) =>
    [
      title,
      ...Object.entries(shared).map(([flag, what]) => row(`--${flag}=…`, what)),
      ...commands.flatMap(({ usage, help, options = {}, switches = {} }) => [
        row(usage, help),
        ...Object.entries(options).map(([flag, what]) =>
          row('', `--${flag}=…  ${what}`)
        ),
        ...Object.entries(switches).map(([flag, what]) =>
          row('', `--${flag}  ${what}`)
        ),
      ]),
    ].join('\n')
  )
  return [`Usage: ${cli} <command>`, ...sections].join('\n\n')
}

/** Runs the command named first in the arguments, or prints the help. */
export async function runCli(cli: string, groups: Group[]) {
  const { params, flags } = parseArgs(process.argv.slice(2))
  const [name, ...rest] = params
  if (!name || name === 'help' || flags.help) {
    console.log(formatHelp(cli, groups))
    return
  }
  try {
    const isNamed = (command: Command) => nameOf(command) === name
    const group = groups.find(({ commands }) => commands.some(isNamed))
    const command = group?.commands.find(isNamed)
    if (!group || !command) {
      throw new CliError(`There's no "${name}" command. See \`${cli} help\``)
    }
    checkFlags(command, flags, group.options)
    group.setUp?.(flags)
    await command.run(rest, flags)
  } catch (error) {
    console.error(error instanceof CliError ? error.message : error)
    process.exitCode = 1
  }
}
