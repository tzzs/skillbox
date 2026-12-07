#!/usr/bin/env node
/**
 * Enforces the commit convention CONTRIBUTING.md used to only describe:
 * every non-merge commit subject is `type(scope)!: subject` with a type from
 * the allowed set. Trailer lines (Co-Authored-By) are not required, but a
 * malformed Co-Authored-By line is rejected.
 *
 * Range selection:
 *   - pull request  → merge-base(origin/$GITHUB_BASE_REF, HEAD)..HEAD
 *   - push          → $GITHUB_EVENT_BEFORE..HEAD (when it is a real SHA)
 *   - local/other   → HEAD only
 *
 * Run with `--all` to audit the whole reachable history (used once to show
 * that the convention was not enforced before this check existed).
 */
import { execFileSync } from 'node:child_process'

const TYPES = ['build', 'chore', 'ci', 'docs', 'feat', 'fix', 'perf', 'refactor', 'style', 'test']
const SUBJECT = new RegExp(`^(${TYPES.join('|')})(\\([a-z0-9-]+\\))?!?: \\S`)
const TRAILER = /^Co-Authored-By: .+ <[^<>@\s]+@[^<>\s]+>$/i

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

function resolveRange() {
  if (process.argv.includes('--all')) return ['--all']
  const base = process.env.GITHUB_BASE_REF
  if (base) {
    if (!/^[A-Za-z0-9._/-]+$/.test(base)) {
      console.error(`Unsupported base ref: ${base}`)
      process.exit(1)
    }
    const mergeBase = git(['merge-base', `origin/${base}`, 'HEAD'])
    return [`${mergeBase}..HEAD`]
  }
  const before = process.env.GITHUB_EVENT_BEFORE
  if (before && /^[0-9a-f]{40}$/.test(before) && !/^0+$/.test(before)) {
    return [`${before}..HEAD`]
  }
  return ['-1', 'HEAD']
}

const range = resolveRange()
const format = '%H%x00%s%x00%b%x00'
const raw = execFileSync('git', ['log', '--no-merges', `--format=${format}`, ...range], {
  encoding: 'utf8',
})

const commits = raw
  .split('\u0000\n')
  .filter((chunk) => chunk.trim() !== '')
  .map((chunk) => {
    const [hash, subject, body] = chunk.split('\u0000')
    return { hash: hash.slice(0, 10), subject: subject ?? '', body: body ?? '' }
  })

const problems = []
for (const commit of commits) {
  if (!SUBJECT.test(commit.subject)) {
    problems.push(`${commit.hash}  subject is not \`type(scope)!: text\` — "${commit.subject}"`)
  }
  for (const line of commit.body.split('\n')) {
    if (/^co-authored-by:/i.test(line.trim()) && !TRAILER.test(line.trim())) {
      problems.push(`${commit.hash}  malformed trailer — "${line.trim()}"`)
    }
  }
}

if (problems.length > 0) {
  console.error(`Commit convention: ${problems.length} problem(s) in ${commits.length} commit(s)`)
  for (const problem of problems) console.error(`  ${problem}`)
  console.error(`\nAllowed types: ${TYPES.join(', ')}`)
  process.exit(1)
}

console.log(`Commit convention: ${commits.length} commit(s) checked, all conform.`)
