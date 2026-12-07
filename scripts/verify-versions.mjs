#!/usr/bin/env node
/**
 * The workspace publishes as one version: every package.json in the monorepo
 * must carry the root version. This used to be a release-readiness checklist
 * item; the release workflow reads the version from the workspace, so a split
 * version silently publishes inconsistent metadata.
 */
import * as fs from 'node:fs'
import * as path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))

const rootVersion = readJson(path.join(root, 'package.json')).version
const manifests = []
for (const dir of ['packages', 'apps']) {
  const absolute = path.join(root, dir)
  if (!fs.existsSync(absolute)) continue
  for (const entry of fs.readdirSync(absolute)) {
    const manifest = path.join(absolute, entry, 'package.json')
    if (fs.existsSync(manifest))
      manifests.push({ file: path.relative(root, manifest), version: readJson(manifest).version })
  }
}

const mismatched = manifests.filter((manifest) => manifest.version !== rootVersion)
if (mismatched.length > 0) {
  console.error(`Workspace versions must all be ${rootVersion}:`)
  for (const manifest of mismatched) {
    console.error(`  ${manifest.file} is ${manifest.version}`)
  }
  process.exit(1)
}

console.log(`Workspace versions: ${manifests.length} package(s) at ${rootVersion}.`)
