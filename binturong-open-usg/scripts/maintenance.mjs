import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const DEFAULT_URLS = {
  production: 'https://binturong-xi.vercel.app',
  preview: 'https://binturong-preview.vercel.app',
}

const EXPECTED_PROJECT_NAME = 'binturong'

export const USAGE = `Usage: npm run maintenance -- <--on|--off> --env <preview|production> [options]

Toggle MAINTENANCE_MODE on Vercel and redeploy the live Git deployment (dry-run by default).

Required:
  --on | --off            Enable (1) or disable (0) maintenance mode
  --env <target>          Target Vercel environment: preview or production

Safety options:
  --apply                 Execute the Vercel CLI commands (omitted = dry-run)
  --confirm-production    Required together with --apply when --env production
  --url <https://...>     Override target deployment URL
  --skip-verify           Skip post-redeploy HTTP status verification
  --help, -h              Show this help
`

export function parseArgs(argv) {
  const opts = {
    action: null,
    env: null,
    apply: false,
    confirmProduction: false,
    skipVerify: false,
    url: null,
    help: false,
  }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--help' || arg === '-h') {
      opts.help = true
    } else if (arg === '--on') {
      if (opts.action && opts.action !== 'on') throw new Error('Specify only one of --on or --off')
      opts.action = 'on'
    } else if (arg === '--off') {
      if (opts.action && opts.action !== 'off') throw new Error('Specify only one of --on or --off')
      opts.action = 'off'
    } else if (arg === '--env') {
      const value = argv[++i]
      if (!value) throw new Error('Missing value for --env (use preview or production)')
      opts.env = value
    } else if (arg.startsWith('--env=')) {
      opts.env = arg.slice('--env='.length)
    } else if (arg === '--url') {
      const value = argv[++i]
      if (!value) throw new Error('Missing value for --url')
      opts.url = value
    } else if (arg.startsWith('--url=')) {
      opts.url = arg.slice('--url='.length)
    } else if (arg === '--apply') {
      opts.apply = true
    } else if (arg === '--confirm-production') {
      opts.confirmProduction = true
    } else if (arg === '--skip-verify') {
      opts.skipVerify = true
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }

  if (opts.help) return opts
  if (!opts.action) throw new Error('Missing required flag: --on or --off')
  if (opts.env !== 'preview' && opts.env !== 'production') {
    throw new Error('Missing or invalid --env (must be preview or production)')
  }
  if (opts.apply && opts.env === 'production' && !opts.confirmProduction) {
    throw new Error(
      'Refusing to mutate Production without --confirm-production (dry-run works without --apply)',
    )
  }

  const targetUrl = opts.url ?? DEFAULT_URLS[opts.env]
  let parsed
  try {
    parsed = new URL(targetUrl)
  } catch {
    throw new Error(`Invalid --url: ${targetUrl}`)
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`Target URL must use https: (${targetUrl})`)
  }
  opts.url = parsed.origin
  return opts
}

export function verifyProjectLink(cwd) {
  const projectFile = resolve(cwd, '.vercel', 'project.json')
  if (!existsSync(projectFile)) {
    throw new Error(
      `Missing ${projectFile}. Run from binturong-open-usg/ with the project linked to pal-su-usg/binturong.`,
    )
  }
  let data
  try {
    data = JSON.parse(readFileSync(projectFile, 'utf8'))
  } catch {
    throw new Error(`Could not parse ${projectFile}`)
  }
  if (data?.projectName !== EXPECTED_PROJECT_NAME) {
    throw new Error(
      `Linked Vercel project is "${data?.projectName ?? 'unknown'}", expected "${EXPECTED_PROJECT_NAME}"`,
    )
  }
  return data
}

export function buildPlan(opts) {
  const value = opts.action === 'on' ? '1' : '0'
  const hostname = new URL(opts.url).host
  const redeployArgs = ['vercel', 'redeploy', hostname]
  if (opts.env === 'production') redeployArgs.push('--target', 'production')
  return {
    value,
    steps: [
      {
        label: 'Verify Vercel CLI authentication',
        args: ['vercel', 'whoami'],
      },
      {
        label: `Set MAINTENANCE_MODE=${value} on ${opts.env}`,
        args: ['vercel', 'env', 'add', 'MAINTENANCE_MODE', opts.env, '--type', 'config', '--force'],
        stdin: value,
      },
      {
        label: `Redeploy live ${opts.env} Git deployment (${hostname})`,
        args: redeployArgs,
      },
    ],
  }
}

export async function verifyTargetStatus(opts, fetchImpl = fetch) {
  const res = await fetchImpl(opts.url, { redirect: 'manual' })
  const cacheControl = res.headers.get('cache-control') ?? ''

  if (opts.env === 'preview') {
    return {
      ok: true,
      note: `Preview responded HTTP ${res.status} (Preview sits behind Vercel Authentication; verify in browser).`,
    }
  }

  if (opts.action === 'on') {
    const ok = res.status === 503 && /no-store/i.test(cacheControl)
    return {
      ok,
      note: ok
        ? `Verified ${opts.url}: HTTP 503 with Cache-Control: ${cacheControl}`
        : `Expected HTTP 503 + Cache-Control: no-store at ${opts.url}, got HTTP ${res.status} (${cacheControl || 'no Cache-Control'})`,
    }
  }

  const ok = res.status === 200
  return {
    ok,
    note: ok
      ? `Verified ${opts.url}: HTTP 200`
      : `Expected HTTP 200 at ${opts.url}, got HTTP ${res.status}`,
  }
}

function runNpx(step, cwd, env = process.env) {
  const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx'
  const result = spawnSync(npxBin, ['--yes', ...step.args], {
    cwd,
    env,
    input: step.stdin,
    stdio: step.stdin ? ['pipe', 'inherit', 'inherit'] : 'inherit',
    shell: process.platform === 'win32',
  })
  if (result.error) throw result.error
  if ((result.status ?? 1) !== 0) {
    throw new Error(`Command failed (${result.status ?? 1}): npx ${step.args.join(' ')}`)
  }
}

export async function main(argv = process.argv.slice(2), cwd = process.cwd()) {
  const opts = parseArgs(argv)
  if (opts.help) {
    console.log(USAGE)
    return 0
  }

  const plan = buildPlan(opts)
  console.log(
    `[maintenance] ${opts.apply ? 'APPLY' : 'DRY-RUN'}: MAINTENANCE_MODE=${plan.value} (${opts.env} -> ${opts.url})`,
  )
  if (opts.action === 'on') {
    console.log(
      '[maintenance] Reminder: deploy while the database is still online so vercel-build can run migrations.',
    )
  }

  if (!opts.apply) {
    console.log('Planned commands (pass --apply to execute):')
    for (const step of plan.steps) {
      const prefix = step.stdin ? `printf '${plan.value}' | ` : ''
      console.log(`  - ${step.label}: ${prefix}npx ${step.args.join(' ')}`)
    }
    return 0
  }

  verifyProjectLink(cwd)
  for (const step of plan.steps) {
    console.log(`\n> ${step.label}`)
    runNpx(step, cwd)
  }

  if (!opts.skipVerify) {
    const check = await verifyTargetStatus(opts)
    console.log(`\n[verify] ${check.note}`)
    if (!check.ok) return 1
  }

  return 0
}

const isEntrypoint =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))

if (isEntrypoint) {
  main()
    .then((code) => {
      process.exitCode = code
    })
    .catch((err) => {
      console.error(`[maintenance] ${err instanceof Error ? err.message : String(err)}`)
      process.exitCode = 1
    })
}
