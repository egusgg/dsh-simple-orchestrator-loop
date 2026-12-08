/**
 * Pack the bundle into dist/ so a DSH profile can install it from a tarball.
 *
 * The archive name follows npm's scoped-package convention, for example
 * `yatagasaru-dsh-simple-orchestrator-loop-1.0.4.tgz`.
 */

import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

/** Pack the package this script belongs to, not the caller's directory. */
const root = fileURLToPath(new URL('..', import.meta.url))

mkdirSync(join(root, 'dist'), { recursive: true })
execFileSync('npm', ['pack', '--pack-destination', 'dist'], {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32',
})
