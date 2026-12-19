// Fails if the React Compiler leaves any component or hook in src/ uncompiled.
// The compiler silently skips a function that breaks the Rules of React or uses
// syntax it can't handle yet (try/finally, throw inside try, or `?:`, `&&`, `||`,
// `??` and `?.` inside try), and the function just loses its memoisation.
//
// The fix is usually to move async or try/catch logic out of the component into
// a plain function, which the compiler doesn't touch.
import path from 'node:path'
import { transformAsync } from '@babel/core'
import reactCompiler from 'babel-plugin-react-compiler'

interface Detail {
  reason?: string
  loc?: { start?: { line?: number } }
}

interface CompilerEvent {
  kind: string
  fnLoc?: { start?: { line?: number } }
  detail?: Detail & { options?: Detail }
}

const root = path.join(import.meta.dirname, '..')
const problems: string[] = []

for await (const file of new Bun.Glob('src/**/*.{ts,tsx}').scan(root)) {
  if (/\.test\.tsx?$/.test(file)) continue

  const logger = {
    logEvent(_filename: string, { kind, detail, fnLoc }: CompilerEvent) {
      if (kind !== 'CompileError' && kind !== 'CompileSkip') return
      const { reason, loc } = detail?.options ?? detail ?? {}
      const line = loc?.start?.line ?? fnLoc?.start?.line ?? '?'
      problems.push(`${file}:${line} ${reason ?? kind}`)
    },
  }

  await transformAsync(await Bun.file(path.join(root, file)).text(), {
    filename: file,
    babelrc: false,
    configFile: false,
    parserOpts: { plugins: ['typescript', 'jsx'] },
    plugins: [[reactCompiler, { logger, panicThreshold: 'none' }]],
  })
}

if (problems.length > 0) {
  console.error(
    `The React Compiler can't compile these. See the top of scripts/react-compiler-check.ts.\n\n${problems.join('\n')}`
  )
  process.exit(1)
}
console.log('React Compiler: every component and hook compiles')
