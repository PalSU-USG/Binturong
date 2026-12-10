import 'dotenv/config'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

// Probe: prove Mongo boot, first-admin
// creation, and the domain draft->publish transition on an empty Mongo database.
async function main() {
  const { commitTransaction, createLocalReq, getPayload, initTransaction, killTransaction } =
    await import('payload')
  const { createFirstSuperAdmin } = await import('../src/collections/Users/bootstrap')
  const { latestPublicationVersion } = await import('../src/jobs/publicationRevision')
  const { transitionDomainRecord } = await import(
    '../src/collections/shared/transitionDomainRecord'
  )
  const { default: config } = await import('../src/payload.config')
  const payload = await getPayload({ config })

  const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
  let admin: string
  if (totalDocs === 0) {
    const pwFile = '/tmp/opencode/proto-admin-password.txt'
    const password =
      process.env.PROTO_ADMIN_PASSWORD ||
      (existsSync(pwFile) ? readFileSync(pwFile, 'utf8').split('\n')[1] : '') ||
      randomBytes(18).toString('hex')
    if (!existsSync(pwFile)) {
      writeFileSync(pwFile, `proto-admin@example.com\n${password}\n`, { mode: 0o600 })
      console.log(`wrote generated admin password to ${pwFile} (0600)`)
    } else {
      console.log(`admin password file already exists: ${pwFile}`)
    }
    const req0 = await createLocalReq({}, payload)
    await initTransaction(req0)
    let account: Awaited<ReturnType<typeof createFirstSuperAdmin>>
    try {
      account = await createFirstSuperAdmin(req0, {
        email: 'proto-admin@example.com',
        name: 'Prototype Admin',
        password,
      })
      await commitTransaction(req0)
    } catch (error) {
      await killTransaction(req0)
      throw error
    }
    admin = String(account.id)
    console.log(`created first super-admin id=${admin}`)
  } else {
    const [first] = (
      await payload.find({ collection: 'users', limit: 1, overrideAccess: true, depth: 0 })
    ).docs as unknown as { id: string }[]
    admin = String(first.id)
    console.log(`users exist (${totalDocs}); using first id=${admin}`)
  }

  const attempt = async () => {
    const adminDoc = await payload.findByID({
      collection: 'users',
      id: admin,
      depth: 0,
      overrideAccess: true,
    })
    const req = await createLocalReq(
      { user: { ...(adminDoc as object), collection: 'users' } as never },
      payload,
    )
    const created = await payload.create({
      collection: 'academic-years',
      data: {
        label: 'PROBE-2026',
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: '2026-12-31T00:00:00.000Z',
        generateSlug: false,
        slug: 'probe-2026',
        _status: 'draft',
      } as never,
      req,
      draft: true,
    })
    console.log(`created draft academic-year id=${String(created.id)}`)
    const head = await latestPublicationVersion(
      req,
      'academic-years',
      String(created.id) as unknown as number,
    )
    console.log(`head versionID=${head.id} hash=${head.hash.slice(0, 12)}...`)
    const result = await transitionDomainRecord(req, {
      collection: 'academic-years',
      documentID: String(created.id) as unknown as number,
      action: 'publish',
      expected: { versionID: head.id, versionHash: head.hash },
    })
    console.log(`transition result: ${JSON.stringify(result)}`)
    const live = await payload.findByID({
      collection: 'academic-years',
      id: String(created.id),
      draft: false,
      depth: 0,
      overrideAccess: true,
    })
    console.log(
      `live doc _status=${live._status} publishedAt=${live.publishedAt ?? 'null'} lastTransition.action=${live.lastTransition?.action ?? 'null'}`,
    )
  }

  // First writes to a not-yet-created collection inside a Mongo transaction hit
  // transient catalog/lock errors; retry the whole sequence with a fresh request.
  for (let i = 0; ; i++) {
    try {
      await attempt()
      break
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (!/catalog changes|please retry|IX lock|WriteConflict/i.test(message) || i >= 2) throw error
      console.log(`retrying sequence (attempt ${i + 2}) after transient Mongo error...`)
      await new Promise((resolve) => setTimeout(resolve, 700))
    }
  }
  await payload.destroy()
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error('PROBE FAILED:', error instanceof Error ? error.message : String(error))
    process.exit(1)
  },
)
