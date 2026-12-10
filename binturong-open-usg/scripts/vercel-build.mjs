import { spawnSync } from 'node:child_process'

// npm_execpath is a JS entry file under npm (and under pnpm on Windows), but the pnpm
// binary itself under pnpm elsewhere — spawning `node <binary>` fails there. Run JS entry
// files through node as before; otherwise spawn the package manager named by the user agent
// (pnpm/yarn/npm), so `pnpm migrate`/`pnpm build:neondb` work as well as the npm forms.
const runner = () => {
  const execpath = process.env.npm_execpath ?? ''
  if (/\.(cjs|mjs|js)$/.test(execpath)) return { command: process.execPath, prefix: [execpath] }
  const name = (process.env.npm_config_user_agent ?? '').split(' ')[0]?.split('/')[0]
  const command = name === 'pnpm' || name === 'yarn' ? name : 'npm'
  return { command, prefix: [] }
}

const run = (args, env = process.env) => {
  const { command, prefix } = runner()
  const result = spawnSync(command, [...prefix, ...args], {
    env,
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  return result.status ?? 1
}

// A Neon pooled host maps to its direct host by dropping the `-pooler` label; a direct
// host is returned unchanged. Non-Neon URLs yield '' (no derivation).
const neonDirectURL = (value) => {
  if (!value) return ''
  try {
    const url = new URL(value)
    const hostname = url.hostname.toLowerCase()
    if (!hostname.endsWith('.neon.tech')) return ''
    url.hostname = hostname.replace(/-pooler(?=\.)/, '')
    return url.href
  } catch {
    return ''
  }
}

const neonDBURL = process.env.NEONDB_URL?.trim() || ''
const runtimeURL = process.env.DATABASE_URL?.trim() || ''
// Derive from NEONDB_URL only when it is the runtime URL (DATABASE_URL unset or identical),
// so a stray NEONDB_URL cannot redirect migrations away from a DATABASE_URL deployment.
const derivedMigrationURL =
  neonDirectURL(neonDBURL && (!runtimeURL || runtimeURL === neonDBURL) ? neonDBURL : '') ||
  neonDirectURL(runtimeURL)

const migrationURL =
  process.env.MIGRATION_DATABASE_URL?.trim() ||
  process.env.DATABASE_URL_UNPOOLED?.trim() ||
  derivedMigrationURL
if (process.env.VERCEL_ENV === 'production' && !migrationURL) {
  throw new Error(
    'Set MIGRATION_DATABASE_URL (Supabase session pooler), DATABASE_URL_UNPOOLED ' +
      '(Neon direct connection), or NEONDB_URL (Neon pooled or direct) before building production',
  )
}
if (migrationURL) {
  let hostname = ''
  try {
    hostname = new URL(migrationURL).hostname.toLowerCase()
  } catch {
    hostname = ''
  }
  if (hostname.endsWith('.neon.tech') && hostname.includes('-pooler.')) {
    throw new Error(
      'Migration URL points at a Neon pooled endpoint (-pooler), which cannot run ' +
        'migrations. Use the direct Neon connection instead: set DATABASE_URL_UNPOOLED ' +
        'to the non-pooler hostname and leave MIGRATION_DATABASE_URL unset.',
    )
  }
}
const migrationEnv = migrationURL ? { ...process.env, DATABASE_URL: migrationURL } : process.env

// `--migrate-only` (the `migrate` npm/pnpm script) stops after migrations, so a Neon
// database can be prepared without a full build; plain `payload migrate` would otherwise
// use the pooled runtime URL from NEONDB_URL/DATABASE_URL.
const migrateOnly = process.argv.includes('--migrate-only')

process.exitCode =
  run(['run', 'payload', '--', 'migrate'], migrationEnv) ||
  (migrateOnly ? 0 : run(['run', 'build']))
