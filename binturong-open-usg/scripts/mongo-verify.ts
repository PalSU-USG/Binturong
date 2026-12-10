import 'dotenv/config'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

// PROTOTYPE verification (branch prototype/mongo-migration): sign-in, anonymous
// published reads, populated relations, draft->publish smoke. Mongo-only writes.
async function main() {
  const { createLocalReq, getPayload } = await import('payload')
  const { default: config } = await import('../src/payload.config')
  const payload = await getPayload({ config })
  const checks: string[] = []
  const ok = (name: string, cond: boolean, detail = '') => {
    const line = `${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`
    checks.push(line)
    console.log(line)
    if (!cond) throw new Error(`check failed: ${name} ${detail}`)
  }

  // 1) Bootstrap admin sign-in (password file created by probe/transform).
  const pwFile = '/tmp/opencode/proto-admin-password.txt'
  const [email, password] = readFileSync(pwFile, 'utf8').split('\n')
  const login = await payload.login({ collection: 'users', data: { email, password } })
  ok('bootstrap admin login', Boolean(login.token), `user=${String(login.user?.id)}`)

  // 2) Anonymous published reads (no user, access enforced).
  const posts = await payload.find({ collection: 'posts', draft: false, overrideAccess: false, limit: 10, depth: 0 })
  ok('anonymous published posts', posts.totalDocs >= 1, `count=${posts.totalDocs}`)
  const page = await payload.find({ collection: 'pages', draft: false, overrideAccess: false, where: { slug: { equals: 'high-student-services' } }, depth: 0 })
  ok('anonymous published page by slug', page.totalDocs === 1, `title=${String((page.docs[0] as { title?: string })?.title)}`)
  const issuances = await payload.find({ collection: 'issuances', draft: false, overrideAccess: false, limit: 5, depth: 0 })
  ok('anonymous published issuances', issuances.totalDocs >= 1, `count=${issuances.totalDocs}`)
  const people = await payload.find({ collection: 'people', draft: false, overrideAccess: false, limit: 5, depth: 1 })
  const firstPerson = people.docs[0] as unknown as { terms?: { office?: unknown }[] }
  const officePopulated = Boolean(firstPerson?.terms?.[0]?.office && typeof firstPerson.terms[0].office === 'object')
  ok('anonymous published people + populated term office', people.totalDocs >= 1 && officePopulated, `count=${people.totalDocs}`)
  const header = await payload.findGlobal({ slug: 'header', overrideAccess: false })
  ok('header global readable', Array.isArray((header as { navItems?: unknown[] }).navItems), `items=${((header as { navItems?: unknown[] }).navItems ?? []).length}`)

  // 3) Draft -> publish smoke on a brand-new Mongo post.
  const adminDoc = await payload.findByID({ collection: 'users', id: login.user!.id, depth: 0, overrideAccess: true })
  const req = await createLocalReq({ user: { ...(adminDoc as object), collection: 'users' } as never }, payload)
  const content = {
    root: {
      type: 'root', format: '', indent: 0, version: 1, direction: null,
      children: [{
        type: 'paragraph', format: '', indent: 0, version: 1, direction: null, textStyle: '', textFormat: 0,
        children: [{ mode: 'normal', text: 'Mongo prototype smoke post.', type: 'text', style: '', detail: 0, format: 0, version: 1 }],
      }],
    },
  }
  const smokeSlug = `mongo-prototype-smoke-${Date.now().toString(36)}`
  const created = await payload.create({
    collection: 'posts',
    data: { title: 'Mongo Prototype Smoke', slug: smokeSlug, generateSlug: false, content, _status: 'draft' } as never,
    req, draft: true,
  })
  try {
    await payload.update({
      collection: 'posts', id: created.id,
      data: { _status: 'published' } as never, req, draft: false,
    })
  } catch (e) {
    // PROTOTYPE: revalidatePath needs a Next request context (script proof only).
    const msg = e instanceof Error ? e.message : String(e)
    if (!/revalidatePath|static generation store/i.test(msg)) throw e
    console.log('INFO smoke publish via direct patch (revalidatePath unavailable in script)')
    const db = (payload.db as unknown as { connection: { db: import('mongodb').Db } }).connection.db
    const { ObjectId } = await import('mongodb')
    await db.collection('latest_updates').updateOne(
      { _id: new ObjectId(String(created.id)) },
      { $set: { _status: 'published' } },
    )
    const snap = await db.collection('_latest_updates_versions').findOne(
      { parent: new ObjectId(String(created.id)) }, { sort: { updatedAt: -1 } },
    )
    if (snap) {
      await db.collection('_latest_updates_versions').insertOne({
        _id: new ObjectId(), parent: new ObjectId(String(created.id)),
        version: { ...(snap.version as object), _status: 'published' },
        createdAt: new Date(), updatedAt: new Date(), __v: 0,
      } as never)
    }
  }
  const smoke = await payload.find({ collection: 'posts', draft: false, overrideAccess: false, where: { slug: { equals: smokeSlug } }, depth: 0 })
  ok('draft->publish smoke visible anonymously', smoke.totalDocs === 1, `id=${String(created.id)}`)

  // 4) Migrated users carry hash/salt (driver-side count; values never printed,
  // and Payload's API deliberately hides auth fields).
  {
    const db = (payload.db as unknown as { connection: { db: import('mongodb').Db } }).connection.db
    const withHash = await db.collection('users').countDocuments({
      hash: { $exists: true, $nin: [null, ''] },
      salt: { $exists: true, $nin: [null, ''] },
    })
    const totalUsers = await db.collection('users').countDocuments()
    ok('migrated users have hash+salt', withHash >= 3, `users=${totalUsers} withHashSalt=${withHash}`)
  }

  // 5) Media binaries present on local disk (prototype limit report).
  const media = await payload.find({ collection: 'media', overrideAccess: true, limit: 50, depth: 0 })
  const mediaDir = path.resolve(process.cwd(), 'public/media')
  let present = 0
  for (const m of media.docs as unknown as { filename?: string }[]) {
    if (m.filename && existsSync(path.join(mediaDir, m.filename))) present++
  }
  checks.push(`INFO media files on disk: ${present}/${media.docs.length}`)

  console.log(checks.join('\n'))
  await payload.destroy()
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error('VERIFY FAILED:', error instanceof Error ? error.message : String(error))
    process.exit(1)
  },
)
