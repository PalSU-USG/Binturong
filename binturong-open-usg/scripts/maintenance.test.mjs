import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { buildPlan, main, parseArgs, verifyProjectLink, verifyTargetStatus } from './maintenance.mjs'

test('parseArgs rejects missing, conflicting, or unknown flags', () => {
  assert.throws(() => parseArgs([]), /--on or --off/)
  assert.throws(() => parseArgs(['--on', '--off', '--env', 'preview']), /only one/)
  assert.throws(() => parseArgs(['--on', '--env', 'staging']), /preview or production/)
  assert.throws(() => parseArgs(['--on', '--env', 'preview', '--bogus']), /Unknown argument/)
  assert.throws(
    () => parseArgs(['--on', '--env', 'preview', '--url', 'http://localhost:3000']),
    /https:/,
  )
})

test('parseArgs blocks Production --apply without --confirm-production', () => {
  assert.throws(
    () => parseArgs(['--on', '--env', 'production', '--apply']),
    /--confirm-production/,
  )

  const dryRun = parseArgs(['--on', '--env', 'production'])
  assert.equal(dryRun.apply, false)
  assert.equal(dryRun.url, 'https://binturong-xi.vercel.app')

  const confirmed = parseArgs(['--off', '--env', 'production', '--apply', '--confirm-production'])
  assert.equal(confirmed.apply, true)
  assert.equal(confirmed.action, 'off')
})

test('buildPlan uses vercel redeploy against the live alias and pipes env value via stdin', () => {
  const prodOn = buildPlan(parseArgs(['--on', '--env', 'production']))
  assert.equal(prodOn.value, '1')
  assert.deepEqual(prodOn.steps[1].args, [
    'vercel',
    'env',
    'add',
    'MAINTENANCE_MODE',
    'production',
    '--type',
    'config',
    '--force',
  ])
  assert.equal(prodOn.steps[1].stdin, '1')
  assert.deepEqual(prodOn.steps[2].args, ['vercel', 'redeploy', 'binturong-xi.vercel.app', '--target', 'production'])

  const previewOff = buildPlan(parseArgs(['--off', '--env', 'preview']))
  assert.equal(previewOff.value, '0')
  assert.equal(previewOff.steps[1].stdin, '0')
  assert.deepEqual(previewOff.steps[2].args, ['vercel', 'redeploy', 'binturong-preview.vercel.app'])
})

test('verifyProjectLink enforces linked binturong project', () => {
  const dir = mkdtempSync(join(tmpdir(), 'binturong-maint-'))
  try {
    assert.throws(() => verifyProjectLink(dir), /Missing/)
    mkdirSync(join(dir, '.vercel'))
    writeFileSync(join(dir, '.vercel', 'project.json'), JSON.stringify({ projectName: 'other' }))
    assert.throws(() => verifyProjectLink(dir), /expected "binturong"/)

    writeFileSync(join(dir, '.vercel', 'project.json'), JSON.stringify({ projectName: 'binturong' }))
    assert.equal(verifyProjectLink(dir).projectName, 'binturong')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('verifyTargetStatus validates 503 + no-store for --on and 200 for --off on production', async () => {
  const fakeFetch = (status, cacheControl = '') => async () => ({
    status,
    headers: new Headers(cacheControl ? { 'cache-control': cacheControl } : {}),
  })

  const onPass = await verifyTargetStatus(
    parseArgs(['--on', '--env', 'production']),
    fakeFetch(503, 'private, no-store'),
  )
  assert.equal(onPass.ok, true)

  const onFailMissingNoStore = await verifyTargetStatus(
    parseArgs(['--on', '--env', 'production']),
    fakeFetch(503, 'public, max-age=60'),
  )
  assert.equal(onFailMissingNoStore.ok, false)

  const offPass = await verifyTargetStatus(
    parseArgs(['--off', '--env', 'production']),
    fakeFetch(200),
  )
  assert.equal(offPass.ok, true)

  const previewCheck = await verifyTargetStatus(
    parseArgs(['--on', '--env', 'preview']),
    fakeFetch(302),
  )
  assert.equal(previewCheck.ok, true)
})

test('main dry-run exits 0 without requiring .vercel/project.json', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'binturong-maint-dry-'))
  try {
    const code = await main(['--on', '--env', 'production'], dir)
    assert.equal(code, 0)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
