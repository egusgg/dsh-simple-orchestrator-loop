/**
 * Syntax-check every runtime module and validate the bundle metadata.
 *
 * The bundle has no build step and no dependencies, so this is the whole
 * pre-commit check: parse each entry point and make sure the locale metadata
 * that Plugin Manager reads points at a real detail document.
 */

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

/** Always check the package this script belongs to, not the caller's directory. */
process.chdir(fileURLToPath(new URL('..', import.meta.url)))

/** Every JavaScript file the bundle ships. */
const MODULES = [
  'index.js',
  'tools.js',
  'prompt-orchestrator.js',
  'prompt-role.js',
  'client.js',
]

for (const file of MODULES) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' })
}

const locale = JSON.parse(readFileSync('locale/en.json', 'utf8'))
const meta = locale.meta ?? {}

for (const field of ['title', 'description', 'detail']) {
  if (typeof meta[field] !== 'string' || meta[field].trim() === '') {
    throw new Error(`locale/en.json: meta.${field} must be a non-empty string`)
  }
}

if (!existsSync(meta.detail)) {
  throw new Error(`locale/en.json: meta.detail points at the missing file ${meta.detail}`)
}

const manifest = JSON.parse(readFileSync('package.json', 'utf8'))
for (const entry of manifest.files) {
  if (entry.includes('*')) continue
  if (!existsSync(entry)) throw new Error(`package.json: files entry ${entry} does not exist`)
}

console.log(`ok: ${MODULES.length} modules parsed, metadata and files list valid`)
