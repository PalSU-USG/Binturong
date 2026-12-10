import { spawnSync } from 'node:child_process'

const run = (args, env = process.env) => {
  const result = spawnSync(process.execPath, [process.env.npm_execpath, ...args], {
    env,
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  return result.status ?? 1
}

const migrationURL = process.env.MIGRATION_DATABASE_URL?.trim()
if (process.env.VERCEL_ENV === 'production' && !migrationURL) {
  throw new Error('Set MIGRATION_DATABASE_URL to the Production session pooler before building')
}
const migrationEnv = migrationURL ? { ...process.env, DATABASE_URL: migrationURL } : process.env

process.exitCode = run(['run', 'payload', '--', 'migrate'], migrationEnv) || run(['run', 'build'])
