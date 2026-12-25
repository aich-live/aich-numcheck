// Inputs for the shared performance check of aich-live/.github. The size is the number of source lines.
import { readFileSync } from 'node:fs'

const geometry = readFileSync(new URL('../site/geometry.js', import.meta.url), 'utf8').trimEnd()

/**
 * The rule gets the text of a file through the few members of the ESLint context that it reads.
 * It goes back to the start of the text at each finding and each division sign,
 * so four times the lines take up to sixteen times as long.
 */
function lint(source, size) {
  const lines = source.split('\n')
  return {
    size,
    limits: { growth: 24 },
    entry: '/eslint',
    prepare: ({ default: { rules } }, size) => ({ rule: rules['no-platform-math'],
      text: Array.from({ length: size }, (_, i) => lines[i % lines.length]).join('\n') }),
    run({ rule, text }) {
      const found = []
      const sourceCode = { text, getLocFromIndex: offset => offset }
      rule.create({ options: [], sourceCode, report: hit => found.push(hit) }).Program({})
      return found
    }
  }
}

export default [
  // Most files of a project have no findings, and all of them are read before each merge.
  { name: 'lint a clean file', ...lint(geometry.replaceAll('Math.', 'portable.').replaceAll('**', '*'), 600) },
  // A file that is not ported yet is where the rule is needed.
  { name: 'lint a file with findings', ...lint(geometry, 300) }
]
