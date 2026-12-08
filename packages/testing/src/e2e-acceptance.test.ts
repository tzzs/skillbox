import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import * as fsSync from 'node:fs'
import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import { createCliHarness, workspaceRootOf, type CliHarness } from './cli-harness.js'

/**
 * The 0.1.0 acceptance journey, automated (docs/e2e-acceptance.md steps 1 and
 * 4–9). It used to be a manual checklist; every assertion here is one of those
 * steps, run as a real CLI subprocess against a temp `SKILLBOX_HOME` with two
 * fake agent config dirs injected through the adapters' documented env seams.
 *
 * Steps the journey cannot cover — a real credential store, real agent installs
 * and the Windows/Linux link strategies — remain manual and are listed in the
 * doc.
 */
const workspaceRoot = workspaceRootOf(import.meta.url)
const cliUnbuilt = !fsSync.existsSync(
  path.join(workspaceRoot, 'packages', 'cli', 'dist', 'index.js'),
)

interface DetectionSummary {
  id: string
  detected: boolean
  skillCount: number
  skillDirectories: string[]
}

interface StatusBody {
  skills: Array<{ name: string; mode: string; status: string; agents: string[] }>
  modified: string[]
}

describe.skipIf(cliUnbuilt)('0.1.0 acceptance journey', () => {
  let cli: CliHarness
  let claudeConfig: string
  let codexConfig: string

  const skill = 'acceptance-demo'
  const run = (args: readonly string[]): ReturnType<CliHarness['run']> =>
    cli.run(args, {
      env: { CLAUDE_CONFIG_DIR: claudeConfig, CODEX_CONFIG_DIR: codexConfig },
    })

  beforeAll(async () => {
    cli = await createCliHarness({ workspaceRoot })
    claudeConfig = path.join(cli.homeRoot, 'claude-config')
    codexConfig = path.join(cli.homeRoot, 'codex-config')
    for (const config of [claudeConfig, codexConfig]) {
      await fs.mkdir(path.join(config, 'skills', 'existing-skill'), { recursive: true })
      await fs.writeFile(path.join(config, 'skills', 'existing-skill', 'SKILL.md'), '# existing\n')
    }
  })

  afterAll(async () => {
    await cli.cleanup()
  })

  it('step 1 — detects both agents and counts their existing skills', async () => {
    const result = await run(['agents', '--json'])
    expect(result.exitCode).toBe(0)

    const { agents } = JSON.parse(result.stdout) as { agents: DetectionSummary[] }
    for (const [id, config] of [
      ['claude', claudeConfig],
      ['codex', codexConfig],
    ] as const) {
      const agent = agents.find((entry) => entry.id === id)
      expect(agent, `${id} must be registered`).toBeDefined()
      expect(agent?.detected).toBe(true)
      expect(agent?.skillCount).toBeGreaterThanOrEqual(1)
      expect(agent?.skillDirectories.some((directory) => directory.startsWith(config))).toBe(true)
    }
  })

  it('steps 4–9 — manifest, lockfile, library, two agents, edit → modified', async () => {
    const created = await run(['create', skill, '--description', 'acceptance demo'])
    expect(created.exitCode).toBe(0)

    // Step 4 — manifest.
    const manifest = await fs.readFile(path.join(cli.repositoryRoot, 'skillbox.yaml'), 'utf8')
    expect(manifest).toContain('version: 1')
    expect(manifest).toContain(`path: skills/${skill}`)
    expect(manifest).toContain('type: local')

    // Step 5 — lockfile: every skill carries a sha256 integrity.
    const lockfilePath = path.join(cli.repositoryRoot, 'skillbox.lock')
    const lockfile = await fs.readFile(lockfilePath, 'utf8')
    expect(lockfile).toContain('lockfileVersion: 1')
    expect(lockfile).toMatch(/integrity: sha256:[0-9a-f]{16,}/)

    // Step 6 — canonical library.
    await expect(
      fs.access(path.join(cli.homeRoot, 'library', 'local', skill, 'SKILL.md')),
    ).resolves.toBeUndefined()

    // Step 7 — the same skill enabled for two agents.
    for (const agent of ['claude', 'codex']) {
      const enabled = await run(['enable', skill, '--agent', agent])
      expect(enabled.exitCode).toBe(0)
    }
    const statusAfterEnable = JSON.parse((await run(['status', '--json'])).stdout) as StatusBody
    const entry = statusAfterEnable.skills.find((candidate) => candidate.name === skill)
    expect(entry?.agents.sort()).toEqual(['claude', 'codex'])
    await expect(fs.access(path.join(claudeConfig, 'skills', skill))).resolves.toBeUndefined()
    await expect(fs.access(path.join(codexConfig, 'skills', skill))).resolves.toBeUndefined()

    // Step 8 — editing the local skill must not touch manifest or lockfile.
    const lockBefore = await fs.readFile(lockfilePath, 'utf8')
    await fs.appendFile(path.join(cli.repositoryRoot, 'skills', skill, 'SKILL.md'), '\n# changed\n')
    await expect(fs.readFile(lockfilePath, 'utf8')).resolves.toBe(lockBefore)

    // Step 9 — integrity reports `modified` before any write rebaselines it.
    const status = JSON.parse((await run(['status', '--json'])).stdout) as StatusBody
    expect(status.skills.find((candidate) => candidate.name === skill)?.status).toBe('modified')
    expect(status.modified).toContain(skill)
  })
})
