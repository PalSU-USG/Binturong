import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const runBuild = (
  migrationURL,
  migrationExit = 0,
  environment = 'preview',
  extraEnv = {},
  extraArgs = [],
) => {
  const directory = mkdtempSync(join(tmpdir(), 'binturong-vercel-build-'))
  try {
    const fakeNpm = join(directory, 'npm.cjs')
    writeFileSync(fakeNpm, `
      console.log(process.argv.slice(2).join(' ') + ': ' + process.env.DATABASE_URL)
      if (process.argv.includes('migrate')) process.exit(${migrationExit})
    `)
    return spawnSync(
      process.execPath,
      [fileURLToPath(new URL('./vercel-build.mjs', import.meta.url)), ...extraArgs],
      {
        encoding: 'utf8',
        env: {
          ...process.env,
          npm_execpath: fakeNpm,
          DATABASE_URL: 'runtime-connection',
          MIGRATION_DATABASE_URL: migrationURL,
          DATABASE_URL_UNPOOLED: '',
          VERCEL_ENV: environment,
          ...extraEnv,
        },
      },
    )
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

test('DATABASE_URL_UNPOOLED supplies the migration connection for Neon', () => {
  const result = runBuild('', 0, 'preview', { DATABASE_URL_UNPOOLED: 'neon-direct-connection' })
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(result.stdout.trim().split(/\r?\n/), [
    'run payload -- migrate: neon-direct-connection',
    'run build: runtime-connection',
  ])
})

test('MIGRATION_DATABASE_URL takes precedence over DATABASE_URL_UNPOOLED', () => {
  const result = runBuild('session-connection', 0, 'preview', {
    DATABASE_URL_UNPOOLED: 'neon-direct-connection',
  })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /run payload -- migrate: session-connection/)
})

test('a Neon pooled endpoint is rejected for migrations', () => {
  const pooled =
    'postgresql://user:pass@ep-cool-123-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require'
  const result = runBuild(pooled)
  assert.equal(result.status, 1)
  assert.equal(result.stdout, '')
  assert.match(result.stderr, /-pooler.*direct|direct.*-pooler/is)
})

test('only NEONDB_URL set derives the direct migration connection', () => {
  const pooled =
    'postgresql://user:pass@ep-cool-123-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require'
  const result = runBuild('', 0, 'production', { DATABASE_URL: '', NEONDB_URL: pooled })
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(result.stdout.trim().split(/\r?\n/), [
    'run payload -- migrate: postgresql://user:pass@ep-cool-123.us-east-2.aws.neon.tech/neondb?sslmode=require',
    'run build:',
  ])
})

test('a direct NEONDB_URL is used as-is for migrations', () => {
  const direct =
    'postgresql://user:pass@ep-cool-123.us-east-2.aws.neon.tech/neondb?sslmode=require'
  const result = runBuild('', 0, 'preview', { DATABASE_URL: '', NEONDB_URL: direct })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /migrate: postgresql:\/\/user:pass@ep-cool-123\.us-east-2/)
})

test('--migrate-only runs migrations and skips the build', () => {
  const pooled =
    'postgresql://user:pass@ep-cool-123-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require'
  const result = runBuild('', 0, 'production', { DATABASE_URL: '', NEONDB_URL: pooled }, [
    '--migrate-only',
  ])
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(result.stdout.trim().split(/\r?\n/), [
    'run payload -- migrate: postgresql://user:pass@ep-cool-123.us-east-2.aws.neon.tech/neondb?sslmode=require',
  ])
})

test('a non-JavaScript npm_execpath (pnpm binary) is spawned as the package manager', () => {
  const directory = mkdtempSync(join(tmpdir(), 'binturong-fake-pnpm-'))
  try {
    const fakePnpm = join(directory, 'pnpm')
    writeFileSync(fakePnpm, '#!/bin/sh\necho "$*: $DATABASE_URL"\n', { mode: 0o755 })
    const result = runBuild(
      '',
      0,
      'preview',
      {
        PATH: `${directory}:${process.env.PATH}`,
        npm_execpath: '/nonexistent/pnpm',
        npm_config_user_agent: 'pnpm/10.0.0 node/v22.0.0',
      },
      ['--migrate-only'],
    )
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /run payload -- migrate: runtime-connection/)
    assert.doesNotMatch(result.stdout, /run build/)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test('Production requires a separate migration URL', () => {
  const result = runBuild('', 0, 'production')
  assert.equal(result.status, 1)
  assert.equal(result.stdout, '')
  assert.match(result.stderr, /Set MIGRATION_DATABASE_URL/)
})
