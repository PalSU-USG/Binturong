import 'dotenv/config'
import { createInterface } from 'node:readline'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'

import { isMongoMode, resolveMongoConfig } from '../src/db/mode'

export function resolveFirstAccountTarget(env: NodeJS.ProcessEnv = process.env) {
  if (isMongoMode(env)) {
    const { mongoURL } = resolveMongoConfig(env)
    if (!mongoURL)
      throw new Error(
        'MongoDB mode is selected but no MongoDB connection string is set; set MONGODB_URI (Atlas) or DATABASE_URL to a mongodb:// connection string',
      )
    const target = new URL(mongoURL)
    const port = target.port || '27017'
    return {
      provider: 'mongodb' as const,
      hostname: target.hostname,
      port,
      pathname: target.pathname,
      display: `${target.hostname}:${port}${target.pathname}`,
    }
  }
  const target = new URL(env.DATABASE_URL || '')
  if (!['postgres:', 'postgresql:'].includes(target.protocol)) {
    throw new Error('DATABASE_URL must be a PostgreSQL connection string')
  }
  const port = target.port || '5432'
  return {
    provider: 'postgres' as const,
    hostname: target.hostname,
    port,
    pathname: target.pathname,
    display: `${target.hostname}:${port}${target.pathname}`,
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: 'string' },
      name: { type: 'string' },
      apply: { type: 'boolean', default: false },
    },
  })
  if (!values.email) {
    throw new Error(
      'Usage: npm run create:first-account -- --email <address> [--name <name>] [--apply]',
    )
  }
  const target = resolveFirstAccountTarget()

  // Prompts read from the terminal so the host check and password stay out of shell history.
  const terminal = Boolean(process.stdin.isTTY)
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal })
  let muted = false
  const output = rl as unknown as { _writeToOutput: (text: string) => void }
  const write = output._writeToOutput.bind(rl)
  output._writeToOutput = (text) => {
    if (!muted) write(text)
  }
  const lines = rl[Symbol.asyncIterator]()
  const ask = async (prompt: string, hidden = false) => {
    process.stdout.write(prompt)
    muted = hidden
    const { value } = await lines.next()
    muted = false
    if (hidden) process.stdout.write('\n')
    return typeof value === 'string' ? value : ''
  }

  let password: string
  try {
    console.log(`Target database: ${target.display}`)
    if ((await ask('Type the host name above to confirm: ')).trim() !== target.hostname) {
      throw new Error('The host name did not match; nothing was changed')
    }
    password = await ask('Password for the first account: ', terminal)
    if ((await ask('Type the password again: ', terminal)) !== password) {
      throw new Error('The passwords did not match; nothing was changed')
    }
  } finally {
    rl.close()
  }

  const { commitTransaction, createLocalReq, getPayload, initTransaction, killTransaction } =
    await import('payload')
  const { createFirstSuperAdmin } = await import('../src/collections/Users/bootstrap')
  const { default: config } = await import('../src/payload.config')
  const payload = await getPayload({ config })
  try {
    // First writes on a fresh MongoDB database can fail with transient catalog
    // errors; retry with a fresh transaction, as the Mongo suites do.
    const transient =
      /catalog changes|TransientTransactionError|please retry|IX lock|WriteConflict|Unable to acquire|ETIMEDOUT|ECONNRESET/i
    for (let attempt = 1; ; attempt++) {
      const req = await createLocalReq({}, payload)
      try {
        await initTransaction(req)
        const account = await createFirstSuperAdmin(req, {
          email: values.email,
          name: values.name,
          password,
        })
        if (values.apply) {
          await commitTransaction(req)
          console.log(
            `Created super-admin ${account.email} (account ${account.id}); sign in at /admin`,
          )
        } else {
          await killTransaction(req)
          console.log(`Dry run: ${account.email} can be created; no changes saved. Add --apply.`)
        }
        break
      } catch (error) {
        await killTransaction(req).catch(() => undefined)
        if (attempt >= 3 || !transient.test(error instanceof Error ? error.message : String(error)))
          throw error
        console.log(`Transient database error on attempt ${attempt}; retrying...`)
      }
    }
  } finally {
    await payload.destroy()
  }
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (invokedDirectly) {
  // The installed adapter retains a pool client; match Payload's CLI exit after cleanup.
  main().then(
    () => process.exit(0),
    (error: unknown) => {
      console.error(error instanceof Error ? error.message : 'Creating the first account failed')
      process.exit(1)
    },
  )
}
