import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import * as path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cliDir = path.join(root, 'packages', 'cli')
const vitest = path.join(root, 'node_modules', 'vitest', 'vitest.mjs')
const prettier = path.join(root, 'node_modules', 'prettier', 'bin', 'prettier.cjs')

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options })
  if ((result.status ?? 1) !== 0) process.exit(result.status ?? 1)
}

// Regenerate the blocks, then let Prettier normalize the table padding so the
// committed files stay `prettier --check`-clean.
run(process.execPath, [vitest, 'run', 'src/readme-reference.test.ts'], {
  cwd: cliDir,
  env: { ...process.env, UPDATE_README: '1' },
})
run(process.execPath, [prettier, '--write', 'README.md', 'README.zh-CN.md'], { cwd: root })
