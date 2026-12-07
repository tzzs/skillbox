import { describe, expect, it } from 'vitest'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Command } from 'commander'
import { createDefaultAgentRegistry } from '@skillbox/core'
import { buildContext, buildProgram } from './program.js'

/**
 * The READMEs hold two tables that are projections of code: the CLI command
 * reference and the supported-agent list. Hand-maintained copies go stale
 * (the command table had been missing 16 commands and the agent table still
 * called five shipped adapters "planned"), so both blocks are generated from
 * the same modules the CLI runs, and this test fails when they drift.
 *
 * Regenerate with `UPDATE_README=1 pnpm --filter @skillbox/cli docs:sync`.
 */

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url))
const readmes = ['README.md', 'README.zh-CN.md'] as const
const update = process.env.UPDATE_README === '1'

interface Block {
  begin: string
  end: string
}

const COMMANDS: Block = {
  begin: '<!-- BEGIN: command-reference -->',
  end: '<!-- END: command-reference -->',
}
const AGENTS: Block = {
  begin: '<!-- BEGIN: agent-reference -->',
  end: '<!-- END: agent-reference -->',
}

/** `list`, `create <name>`, `fleet host add <name> <host>` — the usage tail only. */
function usageOf(command: Command): string {
  const args = command.registeredArguments.map((argument) =>
    argument.required ? `<${argument.name()}>` : `[${argument.name()}]`,
  )
  return [command.name(), ...args].join(' ')
}

/** Every registered command, depth-first, as `skillbox <path>  <description>`. */
function commandReference(): string[] {
  const rows: Array<{ usage: string; description: string }> = []
  const walk = (parent: Command, prefix: readonly string[]): void => {
    for (const command of parent.commands) {
      const usage = usageOf(command)
      rows.push({
        usage: ['skillbox', ...prefix, usage].join(' '),
        description: command.description(),
      })
      walk(command, [...prefix, usage])
    }
  }
  walk(buildProgram(buildContext()), [])
  const width = Math.max(...rows.map((row) => row.usage.length))
  return rows.map((row) => `${row.usage.padEnd(width)}  ${row.description}`)
}

/** The adapters Core registers by default, as a markdown table aligned the way Prettier renders it. */
function agentReference(): string[] {
  const header: [string, string] = ['Agent', 'Adapter ID']
  const registryRows: Array<[string, string]> = createDefaultAgentRegistry()
    .list()
    .map((adapter) => [adapter.name, `\`${adapter.id}\``])
  const width = (column: 0 | 1): number =>
    Math.max(header[column].length, ...registryRows.map((row) => row[column].length))
  const widths: [number, number] = [width(0), width(1)]
  const cell = ([first, second]: [string, string]): string =>
    `| ${first.padEnd(widths[0])} | ${second.padEnd(widths[1])} |`
  // Prettier pads the separator dashes to the column width too.
  const separator: [string, string] = ['-'.repeat(widths[0]), '-'.repeat(widths[1])]
  return [cell(header), cell(separator), ...registryRows.map(cell)]
}

function rendered(name: 'command' | 'agent'): string {
  const body = name === 'command' ? commandReference() : agentReference()
  const lines = name === 'command' ? ['```text', ...body, '```'] : body
  return lines.join('\n')
}

function readBlock(source: string, block: Block, file: string): string {
  const start = source.indexOf(block.begin)
  const end = source.indexOf(block.end, start)
  if (start === -1 || end === -1) {
    throw new Error(`${file}: missing ${block.begin} … ${block.end} markers`)
  }
  // Checkouts on Windows use CRLF; the generated blocks always use LF.
  return source
    .slice(start + block.begin.length, end)
    .replace(/\r\n/g, '\n')
    .trim()
}

/**
 * Markdown tables may be padded differently by the generator and by Prettier
 * (CI runs `prettier --check` after regeneration). Compare the cells, not the
 * whitespace: a row is still exactly the registry's name + id pair.
 */
function normalizedTable(body: string): string[][] {
  return body
    .split('\n')
    .filter((line) => line.trim().startsWith('|'))
    .map((line) =>
      line
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((cell) => cell.trim()),
    )
}

function writeBlock(source: string, block: Block, body: string): string {
  const start = source.indexOf(block.begin)
  const end = source.indexOf(block.end, start)
  return `${source.slice(0, start + block.begin.length)}\n${body}\n${source.slice(end)}`
}

describe.each(readmes)('%s reference blocks', (readme) => {
  const file = path.join(repoRoot, readme)

  it('lists exactly the commands the CLI registers', () => {
    const source = fs.readFileSync(file, 'utf8')
    if (update) {
      fs.writeFileSync(file, writeBlock(source, COMMANDS, rendered('command')))
    }
    expect(readBlock(source, COMMANDS, readme)).toBe(rendered('command'))
  })

  it('lists exactly the agents Core registers', () => {
    const source = fs.readFileSync(file, 'utf8')
    if (update) {
      fs.writeFileSync(file, writeBlock(source, AGENTS, rendered('agent')))
    }
    expect(normalizedTable(readBlock(source, AGENTS, readme))).toEqual(
      normalizedTable(rendered('agent')),
    )
  })
})

describe('install commands in the docs', () => {
  const workspaceNames = new Set<string>()
  for (const dir of ['packages', 'apps']) {
    for (const entry of fs.readdirSync(path.join(repoRoot, dir))) {
      const manifest = path.join(repoRoot, dir, entry, 'package.json')
      if (!fs.existsSync(manifest)) continue
      workspaceNames.add((JSON.parse(fs.readFileSync(manifest, 'utf8')) as { name: string }).name)
    }
  }

  it.each(['README.md', 'README.zh-CN.md', 'INSTALLATION.md', 'CONTRIBUTING.md'])(
    '%s only runs packages that exist in this workspace',
    (doc) => {
      const source = fs.readFileSync(path.join(repoRoot, doc), 'utf8')
      const packages = [...source.matchAll(/\bnpx\s+(@?[a-z0-9][\w./@-]*)/gi)]
        .map((match) => match[1])
        .filter((name): name is string => name !== undefined)
      const unknown = packages.filter((name) => !workspaceNames.has(name))
      expect(unknown).toEqual([])
    },
  )
})
