import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const runBuild = (migrationURL, migrationExit = 0, environment = 'preview') => {
  const directory = mkdtempSync(join(tmpdir(), 'binturong-vercel-build-'))
  try {
    const fakeNpm = join(directory, 'npm.cjs')
    writeFileSync(fakeNpm, `
      console.log(process.argv.slice(2).join(' ') + ': ' + process.env.DATABASE_URL)
      if (process.argv.includes('migrate')) process.exit(${migrationExit})
    `)
    return spawnSync(process.execPath, [fileURLToPath(new URL('./vercel-build.mjs', import.meta.url))], {
      encoding: 'utf8',
      env: {
        ...process.env,
        npm_execpath: fakeNpm,
        DATABASE_URL: 'runtime-connection',
        MIGRATION_DATABASE_URL: migrationURL,
        VERCEL_ENV: environment,
      },
    })
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

test('only migrations receive the session connection', () => {
  const result = runBuild('session-connection')
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(result.stdout.trim().split(/\r?\n/), [
    'run payload -- migrate: session-connection',
    'run build: runtime-connection',
  ])
})

test('an unset migration URL retains the existing build behavior', () => {
  const result = runBuild('')
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /run payload -- migrate: runtime-connection/)
})

test('migration failure stops the build and preserves the exit status', () => {
  const result = runBuild('session-connection', 7)
  assert.equal(result.status, 7, result.stderr)
  assert.doesNotMatch(result.stdout, /run build/)
})

test('Production requires a separate migration URL', () => {
  const result = runBuild('', 0, 'production')
  assert.equal(result.status, 1)
  assert.equal(result.stdout, '')
  assert.match(result.stderr, /Set MIGRATION_DATABASE_URL/)
})
