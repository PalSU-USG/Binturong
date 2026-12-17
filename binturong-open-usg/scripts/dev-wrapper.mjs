// Dual-mode dev/build launcher (Postgres default, MongoDB opt-in).
// Usage:
//   npm run dev                      -> Postgres development mode
//   npm run dev -- --mongodb         -> MongoDB development mode (local replica set)
//   npm run dev -- --mongodb --atlas -> MongoDB development mode (MONGODB_URI)
//   npm run build [-- --mongodb ...] -> same selection for production builds
// The wrapper only selects the database mode via env and spawns the real
// Next.js command; it never syncs data between modes and never writes to a
// database itself.
import { spawn } from 'node:child_process'

const args = process.argv.slice(2)
const command = args[0]
if (!['dev', 'build'].includes(command ?? '')) {
  console.error(`dev-wrapper: expected "dev" or "build", got "${command ?? ''}"`)
  process.exit(2)
}
const flags = new Set(args.slice(1).filter((a) => a.startsWith('-')))
// Wrapper consumes only --mongodb/--atlas; forward everything else (e.g. -p) to Next.
const passthrough = args.slice(1).filter((a) => a !== '--' && a !== '--mongodb' && a !== '--atlas')

const useMongo = flags.has('--mongodb')
const useAtlas = flags.has('--atlas')
if (useAtlas && !useMongo) {
  console.error('dev-wrapper: --atlas implies --mongodb; pass --mongodb --atlas')
  process.exit(2)
}

const env = { ...process.env }
if (useMongo) {
  env.PAYLOAD_DB = 'mongodb'
  if (useAtlas) {
    delete env.MONGODB_SCOPE
    console.info('[dev-wrapper] MongoDB development mode via MONGODB_URI/DATABASE_URL')
  } else {
    env.MONGODB_SCOPE = 'local'
    console.info('[dev-wrapper] MongoDB development mode (local replica set)')
  }
} else {
  delete env.PAYLOAD_DB
  console.info('[dev-wrapper] Postgres development mode (default)')
}

const nextArgs = [command, ...passthrough]
if (command === 'build' && !env.NODE_OPTIONS?.includes('--no-deprecation')) {
  env.NODE_OPTIONS = [env.NODE_OPTIONS, '--no-deprecation'].filter(Boolean).join(' ')
} else if (command === 'dev' && !env.NODE_OPTIONS?.includes('--no-deprecation')) {
  env.NODE_OPTIONS = [env.NODE_OPTIONS, '--no-deprecation'].filter(Boolean).join(' ')
}

const child = spawn('next', nextArgs, { stdio: 'inherit', env })
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (!child.killed) child.kill(signal)
  })
}
child.on('error', (error) => {
  console.error(`dev-wrapper: failed to start next: ${error.message}`)
  process.exit(1)
})
child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal)
    return
  }
  process.exit(code ?? 0)
})
