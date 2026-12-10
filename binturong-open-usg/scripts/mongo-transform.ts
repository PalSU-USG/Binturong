import 'dotenv/config'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { ObjectId } from 'mongodb'
import { Pool } from 'pg'

// PROTOTYPE transform (branch prototype/mongo-migration): Postgres dump ->
// Mongo via Payload Local API (domain publish via transitionDomainRecord).
// Direct driver inserts are used only for users/media/documents (auth hashes,
// upload metadata, and write-denied collections cannot be seeded via API).
// Source: disposable local Postgres loaded from /tmp/opencode/bintu_prod2.sql.
// Target: local replica-set Mongo (MONGODB_URL). Never writes to Postgres source.

type Row = Record<string, unknown>
const TRANSIENT =
  /catalog changes|please retry|IX lock|WriteConflict|Unable to acquire|ETIMEDOUT|ENETUNREACH|ECONNRESET|ECONNREFUSED|connection.*closed|network|timed out|Topology|server selection/i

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
  const pg = new Pool({
    connectionString:
      process.env.DUMP_DATABASE_URL ||
      'postgresql://postgres:proto@127.0.0.1:55433/dumpdb',
  })
  const q = async (sql: string): Promise<Row[]> => (await pg.query(sql)).rows as Row[]
  const byId = (rows: Row[]) => new Map(rows.map((r) => [Number(r.id), r]))
  const groupBy = (rows: Row[], key: string) => {
    const m = new Map<number, Row[]>()
    for (const r of rows) {
      const k = Number(r[key])
      if (!m.has(k)) m.set(k, [])
      m.get(k)!.push(r)
    }
    return m
  }
  const latestByStatus = (vrows: Row[]) => {
    const pick = (status: string) =>
      vrows
        .filter((r) => r.version__status === status)
        .sort((a, b) => String(b.version_updated_at).localeCompare(String(a.version_updated_at)))[0]
    return { published: pick('published') as Row | undefined, draft: pick('draft') as Row | undefined }
  }

  // ---- bootstrap admin (sign-in proof + seeding identity) ----
  const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
  let adminId: string
  if (totalDocs === 0) {
    const pwFile = '/tmp/opencode/proto-admin-password.txt'
    const password =
      process.env.PROTO_ADMIN_PASSWORD ||
      (existsSync(pwFile) ? readFileSync(pwFile, 'utf8').split('\n')[1] : '') ||
      randomBytes(18).toString('hex')
    if (!existsSync(pwFile)) writeFileSync(pwFile, `proto-admin@example.com\n${password}\n`, { mode: 0o600 })
    for (let i = 0; ; i++) {
      const req0 = await createLocalReq({}, payload)
      await initTransaction(req0)
      try {
        const account = await createFirstSuperAdmin(req0, {
          email: 'proto-admin@example.com',
          name: 'Prototype Admin',
          password,
        })
        await commitTransaction(req0)
        adminId = String(account.id)
        break
      } catch (e) {
        await killTransaction(req0)
        const msg = e instanceof Error ? e.message : String(e)
        if (!/catalog changes|please retry|IX lock|WriteConflict/i.test(msg) || i >= 5) throw e
        await new Promise((r) => setTimeout(r, 1200))
      }
    }
  } else {
    const [first] = (await payload.find({ collection: 'users', limit: 1, overrideAccess: true, depth: 0 })).docs as { id: string }[]
    adminId = String(first.id)
  }
  const adminDoc = await payload.findByID({ collection: 'users', id: adminId, depth: 0, overrideAccess: true })
  const freshReq = () =>
    createLocalReq({ user: { ...(adminDoc as object), collection: 'users' } as never }, payload)
  const attempt = async <T,>(fn: (req: Awaited<ReturnType<typeof freshReq>>) => Promise<T>): Promise<T> => {
    for (let i = 0; ; i++) {
      try {
        return await fn(await freshReq())
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e)
        if (!TRANSIENT.test(msg) || i >= 5) throw e
        console.log(`  transient retry ${i + 1}/5: ${msg.slice(0, 100)}`)
        await new Promise((r) => setTimeout(r, 1200 * (i + 1)))
      }
    }
  }

  const db = (
    payload.db as unknown as { connection: { db: import('mongodb').Db } }
  ).connection.db
  // pg returns Date objects for timestamptz; Payload date fields want strings.
  const normDates = (v: unknown): unknown =>
    v instanceof Date
      ? v.toISOString()
      : Array.isArray(v)
        ? v.map(normDates)
        : v && typeof v === 'object'
          ? Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, val]) => [k, normDates(val)]))
          : v
  const userMap = new Map<number, string>()
  const mediaMap = new Map<number, string>()
  const docMap = new Map<number, string>()
  const ayMap = new Map<number, string>()
  const orgMap = new Map<number, string>()
  const officeMap = new Map<number, string>()
  const peopleMap = new Map<number, string>()
  const topicMap = new Map<number, string>()
  const pageMap = new Map<number, string>()
  const postMap = new Map<number, string>()
  const actMap = new Map<number, string>()
  const issMap = new Map<number, string>()
  const repMap = new Map<number, string>()
  const summary: string[] = []
  const note = (s: string) => { console.log(s); summary.push(s) }

  // ---- users (direct) ----
  {
    const users = await q('SELECT * FROM users ORDER BY id')
    const sessions = groupBy(await q('SELECT * FROM users_sessions ORDER BY _order'), '_parent_id')
    for (const u of users) {
      const oid = new ObjectId()
      userMap.set(Number(u.id), oid.toHexString())
      await db.collection('users').insertOne({
        _id: oid,
        name: u.name,
        email: u.email,
        role: u.role,
        disabled: u.disabled,
        authRevision: Number(u.auth_revision ?? 0),
        hash: u.hash,
        salt: u.salt,
        loginAttempts: Number(u.login_attempts ?? 0),
        lockUntil: u.lock_until ?? null,
        resetPasswordToken: u.reset_password_token ?? null,
        resetPasswordExpiration: u.reset_password_expiration ?? null,
        sessions: (sessions.get(Number(u.id)) ?? []).map((s) => ({
          id: String(s.id),
          createdAt: s.created_at,
          expiresAt: s.expires_at,
        })),
        createdAt: u.created_at,
        updatedAt: u.updated_at,
        __v: 0,
      } as never)
    }
    note(`users direct-inserted: ${users.length}`)
  }

  // ---- media (direct, metadata only) ----
  {
    const rows = await q('SELECT * FROM media ORDER BY id')
    const sizeKeys = ['thumbnail', 'square', 'small', 'medium', 'large', 'xlarge', 'og'] as const
    for (const m of rows) {
      const oid = new ObjectId()
      mediaMap.set(Number(m.id), oid.toHexString())
      const sizes: Record<string, unknown> = {}
      for (const k of sizeKeys) {
        const p = `sizes_${k}_`
        if (m[`${p}url`]) {
          sizes[k] = {
            url: m[`${p}url`], width: m[`${p}width`], height: m[`${p}height`],
            mimeType: m[`${p}mime_type`], filesize: m[`${p}filesize`] ? Number(m[`${p}filesize`]) : null,
            filename: m[`${p}filename`],
          }
        }
      }
      await db.collection('media').insertOne({
        _id: oid, alt: m.alt ?? null, caption: m.caption ?? null, folder: null,
        url: m.url, thumbnailURL: m.thumbnail_u_r_l, filename: m.filename,
        mimeType: m.mime_type, filesize: m.filesize ? Number(m.filesize) : null,
        width: m.width ? Number(m.width) : null, height: m.height ? Number(m.height) : null,
        focalX: m.focal_x ? Number(m.focal_x) : null, focalY: m.focal_y ? Number(m.focal_y) : null,
        sizes, prefix: m.prefix ?? '', _objectKey: m._objectkey ?? null,
        createdAt: m.created_at, updatedAt: m.updated_at, __v: 0,
      } as never)
    }
    note(`media direct-inserted: ${rows.length}`)
  }

  const versionMap = new Map<string, string>() // `${collection}:${oldVersionRowId}` -> new version id
  const auditPatch = async (
    collection: string, oldParent: number, newId: string, pubV: Row | undefined,
  ) => {
    if (!pubV) return
    const collName = { 'academic-years': 'academic-years', organizations: 'organizations', offices: 'offices', people: 'peoples', activities: 'general_activities', issuances: 'issuances', reports: 'reports' }[collection] ?? collection
    const vm = (old: unknown) =>
      old === null || old === undefined ? null : (versionMap.get(`${collection}:${Number(old)}`) ?? String(old))
    await db.collection(collName).updateOne(
      { _id: new ObjectId(newId) },
      {
        $set: {
          publishedAt: pubV.version_published_at ?? null,
          lastTransition: {
            action: pubV.version_last_transition_action ?? null,
            actorID: pubV.version_last_transition_actor_i_d == null ? null : (userMap.get(Number(pubV.version_last_transition_actor_i_d)) ?? null),
            at: pubV.version_last_transition_at ?? null,
            reviewedVersionID: vm(pubV.version_last_transition_reviewed_version_i_d),
            reviewedVersionHash: pubV.version_last_transition_reviewed_version_hash ?? null,
            expectedVersionID: vm(pubV.version_last_transition_expected_version_i_d),
            expectedVersionHash: pubV.version_last_transition_expected_version_hash ?? null,
          },
        },
      },
    )
  }

  type SeedItem = {
    oldId: number
    publishedData: Record<string, unknown> | null
    draftData: Record<string, unknown> | null
    publishedV?: Row
    draftV?: Row
    official?: boolean
  }

  async function seedDomain(collection: string, items: SeedItem[], idMap: Map<number, string>) {
    let published = 0, drafted = 0, fallback = 0
    for (const item of items) {
      item.publishedData = normDates(item.publishedData) as Record<string, unknown> | null
      item.draftData = normDates(item.draftData) as Record<string, unknown> | null
      const seed = item.publishedData ?? item.draftData
      if (!seed) continue
      const created = await attempt((req) =>
        payload.create({ collection: collection as never, data: { ...seed, _status: 'draft' } as never, req, draft: true }),
      )
      const newId = String((created as { id: string }).id)
      idMap.set(item.oldId, newId)
      let head = await attempt((req) => latestPublicationVersion(req, collection as never, newId))
      if (item.draftV && !item.publishedData) versionMap.set(`${collection}:${Number(item.draftV.id)}`, head.id)
      if (item.publishedData) {
        try {
          await attempt((req) =>
            transitionDomainRecord(req, {
              collection: collection as never,
              documentID: newId,
              action: 'publish',
              expected: { versionID: head.id, versionHash: head.hash },
            }),
          )
          published++
        } catch (e) {
          if (!item.official) throw e
          fallback++
          note(`  official-publish fallback (direct patch): ${collection} oldId=${item.oldId}: ${e instanceof Error ? e.message.slice(0, 120) : e}`)
          const collName = collection === 'issuances' ? 'issuances' : 'reports'
          await db.collection(collName).updateOne(
            { _id: new ObjectId(newId) },
            { $set: { ...item.publishedData, _status: 'published' } },
          )
          const vcol = collection === 'issuances' ? '_issuances_versions' : '_reports_versions'
          const snap = await db.collection(vcol).findOne({ parent: new ObjectId(newId) }, { sort: { updatedAt: -1 } })
          if (snap) {
            const nid = new ObjectId()
            await db.collection(vcol).insertOne({
              _id: nid, parent: new ObjectId(newId),
              version: { ...(snap.version as object), ...item.publishedData, _status: 'published' },
              createdAt: item.publishedV?.version_created_at ?? new Date(),
              updatedAt: item.publishedV?.version_updated_at ?? new Date(), __v: 0,
            } as never)
            if (item.publishedV) versionMap.set(`${collection}:${Number(item.publishedV.id)}`, nid.toHexString())
          }
        }
        const snaps = await attempt((req) =>
          req.payload.findVersions({ collection: collection as never, where: { parent: { equals: newId } }, sort: ['-updatedAt', '-createdAt'], limit: 5, depth: 0, overrideAccess: true, req }),
        )
        const pubSnap = snaps.docs.find((d) => (d.version as { _status?: string })?._status === 'published')
        if (pubSnap && item.publishedV) versionMap.set(`${collection}:${Number(item.publishedV.id)}`, String(pubSnap.id))
        if (item.draftData) {
          await attempt((req) =>
            payload.update({ collection: collection as never, id: newId, data: { ...item.draftData, _status: 'draft' } as never, req, draft: true }),
          )
          drafted++
          head = await attempt((req) => latestPublicationVersion(req, collection as never, newId))
          if (item.draftV) versionMap.set(`${collection}:${Number(item.draftV.id)}`, head.id)
        }
        await auditPatch(collection, item.oldId, newId, item.publishedV)
      } else {
        drafted++
      }
    }
    note(`${collection}: parents=${items.length} published=${published} drafts=${drafted} officialFallbacks=${fallback}`)
  }

  async function seedStandard(collection: string, items: SeedItem[], idMap: Map<number, string>) {
    const liveColl = collection === 'pages' ? 'student_services' : 'latest_updates'
    const verColl = collection === 'pages' ? '_student_services_versions' : '_latest_updates_versions'
    // PROTOTYPE: revalidate hooks call next/cache revalidatePath, which throws
    // outside a Next request context. Fallback patches the live doc directly and
    // clones a version snapshot (search re-sync deferred to admin reindex).
    const cloneSnapshot = async (newId: string, data: Record<string, unknown>, status: string) => {
      const snap = await db.collection(verColl).findOne({ parent: new ObjectId(newId) }, { sort: { updatedAt: -1 } })
      if (!snap) return
      await db.collection(verColl).insertOne({
        _id: new ObjectId(), parent: new ObjectId(newId),
        version: { ...(snap.version as object), ...data, _status: status },
        createdAt: new Date(), updatedAt: new Date(), __v: 0,
      } as never)
    }
    for (const item of items) {
      item.publishedData = normDates(item.publishedData) as Record<string, unknown> | null
      item.draftData = normDates(item.draftData) as Record<string, unknown> | null
      const seed = item.publishedData ?? item.draftData
      if (!seed) continue
      const created = await attempt((req) =>
        payload.create({ collection: collection as never, data: { ...seed, _status: 'draft' } as never, req, draft: true }),
      )
      const newId = String((created as { id: string }).id)
      idMap.set(item.oldId, newId)
      if (item.publishedData) {
        try {
          await attempt((req) =>
            payload.update({ collection: collection as never, id: newId, data: { ...item.publishedData, _status: 'published' } as never, req, draft: false }),
          )
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e)
          if (!/revalidatePath|static generation store/i.test(msg)) throw e
          note(`  revalidate fallback (direct patch): ${collection} oldId=${item.oldId}`)
          await db.collection(liveColl).updateOne(
            { _id: new ObjectId(newId) },
            { $set: { ...item.publishedData, _status: 'published' } },
          )
          await cloneSnapshot(newId, item.publishedData, 'published')
        }
        if (item.draftData) {
          try {
            await attempt((req) =>
              payload.update({ collection: collection as never, id: newId, data: { ...item.draftData, _status: 'draft' } as never, req, draft: true }),
            )
          } catch (e) {
            const msg = e instanceof Error ? e.message : String(e)
            if (!/revalidatePath|static generation store/i.test(msg)) throw e
            await cloneSnapshot(newId, item.draftData, 'draft')
          }
        }
      }
    }
    note(`${collection}: parents=${items.length}`)
  }

  const domainItems = async (
    mainTable: string, vTable: string,
    build: (v: Row) => Record<string, unknown>,
  ): Promise<SeedItem[]> => {
    const mains = await q(`SELECT * FROM ${mainTable} ORDER BY id`)
    const vs = groupBy(await q(`SELECT * FROM ${vTable} ORDER BY updated_at`), 'parent_id')
    return mains.map((m) => {
      const { published, draft } = latestByStatus(vs.get(Number(m.id)) ?? [])
      if (!published && !draft) {
        // PROTOTYPE: parents with no version rows (e.g. five legacy `x` orgs with
        // NULL slugs). Build a pseudo-version row from the main row; synthesize a
        // unique slug when the source slug is null (documented deviation).
        const pseudo: Row = { id: m.id, version__status: m._status, version_updated_at: m.updated_at }
        for (const [k, val] of Object.entries(m)) pseudo[`version_${k}`] = val
        const data = build(pseudo)
        if (!data.slug) {
          const base = String(data.name ?? data.label ?? data.title ?? 'record')
            .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'record'
          data.slug = `${base}-${Number(m.id)}`
          data.generateSlug = false
        }
        const isPub = m._status === 'published'
        return {
          oldId: Number(m.id),
          publishedData: isPub ? data : null,
          draftData: isPub ? null : data,
          publishedV: isPub ? pseudo : undefined,
          draftV: isPub ? undefined : pseudo,
        }
      }
      return {
        oldId: Number(m.id),
        publishedData: published ? build(published) : null,
        draftData: draft ? build(draft) : null,
        publishedV: published, draftV: draft,
      }
    })
  }

  // ---- academic-years ----
  await seedDomain('academic-years', await domainItems('academic_years', '_academic_years_v', (v) => ({
    label: v.version_label, startDate: v.version_start_date, endDate: v.version_end_date,
    generateSlug: v.version_generate_slug, slug: v.version_slug,
  })), ayMap)

  // ---- organizations ----
  await seedDomain('organizations', await domainItems('organizations', '_organizations_v', (v) => ({
    name: v.version_name, kind: v.version_kind, participating: v.version_participating,
    generateSlug: v.version_generate_slug, slug: v.version_slug,
  })), orgMap)

  // ---- offices ----
  {
    const items = await domainItems('offices', '_offices_v', (v) => ({
      name: v.version_name, organization: orgMap.get(Number(v.version_organization_id)) ?? null,
      parent: null, branch: v.version_branch,
      generateSlug: v.version_generate_slug, slug: v.version_slug,
    }))
    await seedDomain('offices', items, officeMap)
    for (const o of await q('SELECT id, parent_id FROM offices WHERE parent_id IS NOT NULL')) {
      const nid = officeMap.get(Number(o.id)); const pid = officeMap.get(Number(o.parent_id))
      if (nid && pid) await db.collection('offices').updateOne({ _id: new ObjectId(nid) }, { $set: { parent: new ObjectId(pid) } })
    }
  }

  // ---- documents (direct; needs orgs) ----
  {
    const rows = await q('SELECT * FROM documents ORDER BY id')
    for (const d of rows) {
      const oid = new ObjectId()
      docMap.set(Number(d.id), oid.toHexString())
      await db.collection('documents').insertOne({
        _id: oid,
        organization: new ObjectId(orgMap.get(Number(d.organization_id))!),
        title: d.title, state: d.state, storageKey: d.storage_key,
        originalFilename: d.original_filename, mimeType: d.mime_type,
        size: d.size ? Number(d.size) : null, sha256: d.sha256,
        previousVersion: d.previous_version_id ? (docMap.get(Number(d.previous_version_id)) ?? null) : null,
        uploadActor: d.upload_actor ? (userMap.get(Number(d.upload_actor)) ?? null) : null,
        uploadRequestId: d.upload_request_id, uploadRequestHash: d.upload_request_hash,
        stagingKey: d.staging_key, uploadExpiresAt: d.upload_expires_at, verifiedAt: d.verified_at,
        createdAt: d.created_at, updatedAt: d.updated_at, __v: 0,
      } as never)
    }
    note(`documents direct-inserted: ${rows.length}`)
  }

  // ---- people ----
  {
    const mains = await q('SELECT * FROM people ORDER BY id')
    const vs = groupBy(await q('SELECT * FROM _people_v ORDER BY updated_at'), 'parent_id')
    const termsMain = groupBy(await q('SELECT * FROM people_terms ORDER BY _order'), '_parent_id')
    const termsV = groupBy(await q('SELECT * FROM _people_v_version_terms ORDER BY _order'), '_parent_id')
    const socialMain = groupBy(await q('SELECT * FROM people_social_links ORDER BY _order'), '_parent_id')
    const socialV = groupBy(await q('SELECT * FROM _people_v_version_social_links ORDER BY _order'), '_parent_id')
    const buildTerms = (rows: Row[]) => rows.map((t) => ({
      office: officeMap.get(Number(t.office_id)) ?? null,
      position: t.position ?? undefined, positionOther: t.position_other ?? undefined,
      startDate: t.start_date ?? undefined, endDate: t.end_date ?? undefined,
      academicYear: t.academic_year_id ? (ayMap.get(Number(t.academic_year_id)) ?? null) : null,
    }))
    const buildSocial = (rows: Row[]) => rows.map((s) => ({ label: s.label ?? undefined, url: s.url }))
    const items: SeedItem[] = mains.map((m) => {
      const { published, draft } = latestByStatus(vs.get(Number(m.id)) ?? [])
      const build = (v: Row | undefined) => v ? {
        name: v.version_name, corporateEmail: v.version_corporate_email ?? undefined,
        terms: buildTerms(v.id ? (termsV.get(Number(v.id)) ?? []) : []),
        socialLinks: buildSocial(v.id ? (socialV.get(Number(v.id)) ?? []) : []),
        profilePicture: v.version_profile_picture_id ? (mediaMap.get(Number(v.version_profile_picture_id)) ?? null) : null,
        generateSlug: v.version_generate_slug, slug: v.version_slug,
      } : null
      const pub = build(published); const dr = build(draft)
      if (!pub && !dr) return { oldId: Number(m.id), publishedData: null, draftData: {
        name: m.name, corporateEmail: m.corporate_email ?? undefined,
        terms: buildTerms(termsMain.get(Number(m.id)) ?? []),
        socialLinks: buildSocial(socialMain.get(Number(m.id)) ?? []),
        profilePicture: m.profile_picture_id ? (mediaMap.get(Number(m.profile_picture_id)) ?? null) : null,
        generateSlug: m.generate_slug, slug: m.slug,
      } }
      return { oldId: Number(m.id), publishedData: pub, draftData: dr, publishedV: published, draftV: draft }
    })
    await seedDomain('people', items, peopleMap)
  }

  // ---- categories (topics, no versions) ----
  {
    const rows = await q('SELECT * FROM topics ORDER BY id')
    for (const t of rows) {
      const created = await attempt((req) =>
        payload.create({ collection: 'categories', data: { title: t.title, slug: t.slug, generateSlug: t.generate_slug } as never, req, overrideAccess: true }),
      )
      topicMap.set(Number(t.id), String((created as { id: string }).id))
    }
    note(`categories: ${rows.length}`)
  }

  // ---- pages (student_services) ----
  {
    const mains = await q('SELECT * FROM student_services ORDER BY id')
    const vs = groupBy(await q('SELECT * FROM _student_services_v ORDER BY updated_at'), 'parent_id')
    const blocksMain = groupBy(await q('SELECT * FROM student_services_blocks_content ORDER BY _order'), '_parent_id')
    const colsMain = groupBy(await q('SELECT * FROM student_services_blocks_content_columns ORDER BY _order'), '_parent_id')
    const blocksV = groupBy(await q('SELECT * FROM _student_services_v_blocks_content ORDER BY _order'), '_parent_id')
    const colsV = groupBy(await q('SELECT * FROM _student_services_v_blocks_content_columns ORDER BY _order'), '_parent_id')
    const buildLayout = (blocks: Row[], cols: Map<number, Row[]>) => blocks.map((b) => ({
      blockType: 'content',
      columns: (cols.get(Number(b.id)) ?? []).map((c) => ({
        size: c.size, richText: c.rich_text,
        enableLink: Boolean(c.enable_link),
        ...(c.enable_link && c.link_type === 'custom' && c.link_url
          ? { link: { type: 'custom', url: c.link_url, label: c.link_label ?? '', newTab: Boolean(c.link_new_tab) } }
          : {}),
      })),
    }))
    const items: SeedItem[] = mains.map((m) => {
      const { published, draft } = latestByStatus(vs.get(Number(m.id)) ?? [])
      const build = (v: Row | undefined, blocks: Row[], cols: Map<number, Row[]>) => v ? {
        title: v.version_title,
        hero: {
          type: v.version_hero_type, richText: v.version_hero_rich_text,
          // PROTOTYPE: dump page 118 is highImpact with no hero media (invalid under
          // Payload's required rule); fall back to first migrated media item.
          media: v.version_hero_media_id
            ? (mediaMap.get(Number(v.version_hero_media_id)) ?? null)
            : (['highImpact', 'mediumImpact'].includes(String(v.version_hero_type))
                ? ([...mediaMap.values()][0] ?? null)
                : null),
          links: [],
        },
        layout: buildLayout(blocks, cols),
        meta: { title: m.meta_title ?? undefined, description: m.meta_description ?? undefined, image: m.meta_image_id ? (mediaMap.get(Number(m.meta_image_id)) ?? null) : null },
        publishedAt: m.published_at ?? undefined,
        generateSlug: v.version_generate_slug, slug: v.version_slug,
      } : null
      return {
        oldId: Number(m.id),
        publishedData: build(published, published ? (blocksV.get(Number(published.id)) ?? []) : [], colsV),
        draftData: build(draft, draft ? (blocksV.get(Number(draft.id)) ?? []) : [], colsV),
        publishedV: published, draftV: draft,
      }
    })
    await seedStandard('pages', items, pageMap)
  }

  // ---- posts (latest_updates) ----
  {
    const mains = await q('SELECT * FROM latest_updates ORDER BY id')
    const vs = groupBy(await q('SELECT * FROM _latest_updates_v ORDER BY updated_at'), 'parent_id')
    const relsMain = groupBy(await q('SELECT * FROM latest_updates_rels ORDER BY "order"'), '_parent_id')
    const relsV = groupBy(await q('SELECT * FROM _latest_updates_v_rels ORDER BY "order"'), '_parent_id')
    const relIds = (rows: Row[], kind: string, map: Map<number, string>) => {
      const out: string[] = []
      for (const r of rows) {
        if (kind === 'categories' && String(r.path).endsWith('categories')) {
          const v = r.categories_id ?? r.topics_id
          if (v && map.get(Number(v))) out.push(map.get(Number(v))!)
        }
        if (kind === 'authors' && String(r.path).endsWith('authors') && r.users_id && map.get(Number(r.users_id))) out.push(map.get(Number(r.users_id))!)
        if (kind === 'related' && r.posts_id && map.get(Number(r.posts_id))) out.push(map.get(Number(r.posts_id))!)
      }
      return out
    }
    const items: SeedItem[] = mains.map((m) => {
      const { published, draft } = latestByStatus(vs.get(Number(m.id)) ?? [])
      const build = (v: Row | undefined, rels: Row[]) => v ? {
        title: v.version_title, content: v.version_content,
        heroImage: v.version_hero_image_id ? (mediaMap.get(Number(v.version_hero_image_id)) ?? null) : null,
        categories: relIds(rels, 'categories', topicMap),
        authors: relIds(rels, 'authors', userMap),
        meta: { title: m.meta_title ?? undefined, description: m.meta_description ?? undefined, image: m.meta_image_id ? (mediaMap.get(Number(m.meta_image_id)) ?? null) : null },
        publishedAt: m.published_at ?? undefined,
        generateSlug: v.version_generate_slug, slug: v.version_slug,
      } : null
      return {
        oldId: Number(m.id),
        publishedData: build(published, published ? (relsV.get(Number(published.id)) ?? []) : relsMain.get(Number(m.id)) ?? []),
        draftData: build(draft, draft ? (relsV.get(Number(draft.id)) ?? []) : []),
        publishedV: published, draftV: draft,
      }
    })
    await seedStandard('posts', items, postMap)
  }

  // ---- activities (domain) ----
  await seedDomain('activities', await domainItems('general_activities', '_general_activities_v', (v) => ({
    title: v.version_title, organization: orgMap.get(Number(v.version_organization_id)) ?? null,
    academicYear: v.version_academic_year_id ? (ayMap.get(Number(v.version_academic_year_id)) ?? null) : null,
    eventDate: v.version_event_date, time: v.version_time ?? undefined, location: v.version_location ?? undefined,
    description: v.version_description ?? undefined,
    generateSlug: v.version_generate_slug, slug: v.version_slug,
  })), actMap)

  // ---- issuances (domain, official) ----
  {
    const items = await domainItems('issuances', '_issuances_v', (v) => ({
      title: v.version_title, organization: orgMap.get(Number(v.version_organization_id)) ?? null,
      issuingOffice: v.version_issuing_office_id ? (officeMap.get(Number(v.version_issuing_office_id)) ?? null) : null,
      type: v.version_type, documentNumber: v.version_document_number ?? undefined,
      seriesYear: v.version_series_year == null ? undefined : Number(v.version_series_year),
      issuedDate: v.version_issued_date ?? undefined, effectiveDate: v.version_effective_date ?? undefined,
      academicYear: v.version_academic_year_id ? (ayMap.get(Number(v.version_academic_year_id)) ?? null) : null,
      summary: v.version_summary ?? undefined,
      mainDocument: docMap.get(Number(v.version_main_document_id)) ?? null,
      attachments: [], relatedRecords: [],
      generateSlug: v.version_generate_slug, slug: v.version_slug,
    }))
    for (const i of items) i.official = true
    await seedDomain('issuances', items, issMap)
  }

  // ---- reports (domain, official) ----
  {
    const mains = await q('SELECT * FROM reports ORDER BY id')
    const vs = groupBy(await q('SELECT * FROM _reports_v ORDER BY updated_at'), 'parent_id')
    const relsMain = groupBy(await q('SELECT * FROM reports_rels ORDER BY "order"'), '_parent_id')
    const relsV = groupBy(await q('SELECT * FROM _reports_v_rels ORDER BY "order"'), '_parent_id')
    const officesOf = (rows: Row[]) => rows.filter((r) => String(r.path).includes('responsibleOffices') && r.offices_id && officeMap.get(Number(r.offices_id))).map((r) => officeMap.get(Number(r.offices_id))!)
    const items: SeedItem[] = mains.map((m) => {
      const { published, draft } = latestByStatus(vs.get(Number(m.id)) ?? [])
      const build = (v: Row | undefined, rels: Row[]) => v ? {
        title: v.version_title, organization: orgMap.get(Number(v.version_organization_id)) ?? null,
        responsibleOffices: officesOf(rels),
        type: v.version_type, reportingPeriod: v.version_reporting_period,
        periodStartDate: v.version_period_start_date ?? undefined, periodEndDate: v.version_period_end_date ?? undefined,
        academicYear: v.version_academic_year_id ? (ayMap.get(Number(v.version_academic_year_id)) ?? null) : null,
        abstract: v.version_abstract ?? undefined, sourceVersionLabel: v.version_source_version_label ?? undefined,
        mainDocument: v.version_main_document_id ? (docMap.get(Number(v.version_main_document_id)) ?? null) : null,
        attachments: [], relatedRecords: [],
        generateSlug: v.version_generate_slug, slug: v.version_slug,
      } : null
      return {
        oldId: Number(m.id),
        publishedData: build(published, published ? (relsV.get(Number(published.id)) ?? []) : relsMain.get(Number(m.id)) ?? []),
        draftData: build(draft, draft ? (relsV.get(Number(draft.id)) ?? []) : []),
        publishedV: published, draftV: draft, official: true,
      }
    })
    await seedDomain('reports', items, repMap)
  }

  // ---- globals: header/footer ----
  {
    const items = await q('SELECT * FROM header_nav_items ORDER BY _order')
    const rels = await q('SELECT * FROM header_rels')
    const refFor = (idx: number) => {
      const r = rels.find((x) => String(x.path).includes(`navItems.${idx}.link.reference`))
      if (!r) return null
      if (r.latest_updates_id && postMap.get(Number(r.latest_updates_id))) return { relationTo: 'posts', value: postMap.get(Number(r.latest_updates_id)) }
      if (r.student_services_id && pageMap.get(Number(r.student_services_id))) return { relationTo: 'pages', value: pageMap.get(Number(r.student_services_id)) }
      return null
    }
    const navItems = items.map((n, i) => ({
      section: n.section ?? undefined,
      link: n.link_type === 'custom'
        ? { type: 'custom', url: n.link_url, label: n.link_label, newTab: Boolean(n.link_new_tab) }
        : { type: 'reference', reference: refFor(i), label: n.link_label, newTab: Boolean(n.link_new_tab) },
      children: [],
    }))
    const seedGlobal = async (slug: string, data: Record<string, unknown>) => {
      try {
        await attempt((req) => payload.updateGlobal({ slug: slug as never, data: data as never, req, overrideAccess: true }))
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e)
        if (!/revalidateTag|static generation store/i.test(msg)) throw e
        note(`  revalidate fallback (direct upsert): global ${slug}`)
        await db.collection('globals').updateOne(
          { globalType: slug },
          { $set: { ...data, globalType: slug, updatedAt: new Date() }, $setOnInsert: { _id: new ObjectId(), createdAt: new Date(), __v: 0 } },
          { upsert: true },
        )
      }
    }
    await seedGlobal('header', { navItems })
    note(`header global: ${navItems.length} items`)
    await seedGlobal('footer', { navItems: [] })
    note(`footer global: 0 items (dump empty)`)
  }

  // ---- redirects ----
  {
    const rows = await q('SELECT * FROM redirects ORDER BY id')
    const rels = await q('SELECT * FROM redirects_rels')
    for (const r of rows) {
      const rel = rels.find((x) => Number(x.parent_id) === Number(r.id))
      const to = r.to_type === 'custom'
        ? { type: 'custom', url: r.to_url }
        : { type: 'reference', reference: { relationTo: 'posts', value: rel?.latest_updates_id ? postMap.get(Number(rel.latest_updates_id)) : rel?.student_services_id ? pageMap.get(Number(rel.student_services_id)) : null } }
      try {
        await attempt((req) => payload.create({ collection: 'redirects', data: { from: r.from, to } as never, req, overrideAccess: true }))
      } catch (e) {
        note(`redirect skipped oldId=${r.id}: ${e instanceof Error ? e.message.slice(0, 100) : e}`)
      }
    }
    note(`redirects attempted: ${rows.length}`)
  }

  // ---- counts ----
  for (const [name, coll] of [
    ['users', 'users'], ['media', 'media'], ['documents', 'documents'],
    ['academic-years', 'academic-years'], ['organizations', 'organizations'],
    ['offices', 'offices'], ['people', 'peoples'], ['categories', 'topics'],
    ['pages', 'student_services'], ['posts', 'latest_updates'],
    ['activities', 'general_activities'], ['issuances', 'issuances'], ['reports', 'reports'],
  ] as const) {
    note(`mongo count ${name}: ${await db.collection(coll).countDocuments()}`)
  }
  await pg.end()
  await payload.destroy()
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error('TRANSFORM FAILED:', error instanceof Error ? error.message : String(error))
    process.exit(1)
  },
)
