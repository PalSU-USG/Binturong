import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { postgresAdapter } from '@payloadcms/db-postgres'
import sharp from 'sharp'
import path from 'path'
import { buildConfig, type CollectionConfig, PayloadRequest } from 'payload'
import { fileURLToPath } from 'url'

import { Categories } from './collections/Categories'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Users } from './collections/Users'
import { AccessRequests } from './collections/AccessRequests'
import { Organizations } from './collections/Organizations'
import { AcademicYears } from './collections/AcademicYears'
import { Offices } from './collections/Offices'
import { People } from './collections/People'
import { Activities } from './collections/Activities'
import { Documents } from './collections/Documents'
import { Issuances } from './collections/Issuances'
import { Reports } from './collections/Reports'
import { Footer } from './Footer/config'
import { Header } from './Header/config'
import { adminCopy } from './admin/copy'
import { installGoogleSessionEndpoints } from './auth/supabaseStrategy'
import { hiddenBelow } from './admin/navVisibility'
import { plugins } from './plugins'
import { defaultLexical } from '@/fields/defaultLexical'
import { getServerSideURL } from './utilities/getURL'
import { databasePool } from './utilities/databasePool'
import { emailAdapter } from './utilities/emailAdapter'
import { publishContent } from './access/contentAccess'
import { scheduledPublication } from './jobs/authorizePublication'
import { domainCollections } from './collections/shared/domainCollections'
import { assertPublishedIdSetCacheEnv } from './search/publishedIdSetCache'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Dual-database development modes (runtime-exclusive; restart to switch):
// - PAYLOAD_DB=mongodb  -> MongoDB development mode (opt-in via dev:mongodb /
//   build:mongodb scripts). URL: MONGODB_URI (Atlas SRV) wins, then MONGODB_URL,
//   then MONGO_URI (the template name some Vercel preview envs carry), then —
//   local scope only — the single-node replica set default.
// - otherwise           -> Postgres development mode (default; Supabase Postgres).
// Deployment exception: the Vercel build wrapper sets PAYLOAD_DB only for the
// build process; serverless functions re-evaluate this file with project env.
// So in a Vercel runtime (VERCEL_ENV set) with MONGODB_URI (or the preview
// template's MONGO_URI) present and PAYLOAD_DB unset, MongoDB mode is
// selected. Explicit PAYLOAD_DB always wins; local unset stays Postgres
// (URI presence alone never flips local dev).
const payloadDB = process.env.PAYLOAD_DB?.trim().toLowerCase()
const mongoMode =
  payloadDB === 'mongodb' ||
  (payloadDB !== 'postgres' &&
    Boolean(process.env.VERCEL_ENV) &&
    Boolean(process.env.MONGODB_URI?.trim() || process.env.MONGO_URI?.trim()))
// MONGODB_SCOPE=local forces the local replica set even when MONGODB_URI is set
// (dev:mongodb defaults to local; Atlas requires an explicit scope change).
const mongoScopeLocal = process.env.MONGODB_SCOPE?.trim().toLowerCase() === 'local'
// Atlas SRV URIs often carry no database path; mongoose would default to `test`.
// Inject the prototype database name into the path when it is missing.
const withDatabase = (raw: string | undefined): string | undefined => {
  if (!raw) return raw
  try {
    const u = new URL(raw)
    if (!u.pathname || u.pathname === '/') u.pathname = '/binturong_mongo_proto'
    return u.toString()
  } catch {
    return raw
  }
}
const mongoURL = mongoMode
  ? mongoScopeLocal
    ? // Local scope: honor an explicit MONGODB_URL (tests point it at the
      // throwaway test database); otherwise the seeded prototype database.
      withDatabase(process.env.MONGODB_URL) ||
      'mongodb://127.0.0.1:27017/binturong_mongo_proto?replicaSet=rs0'
    : withDatabase(process.env.MONGODB_URI || process.env.MONGODB_URL || process.env.MONGO_URI)
  : undefined
if (mongoMode && !mongoURL)
  throw new Error(
    'MongoDB mode is selected but no MongoDB connection string is set; set MONGODB_URI (Atlas), MONGODB_URL, or MONGO_URI',
  )
if (mongoMode) {
  console.info(
    mongoScopeLocal
      ? '[dev-mode] MongoDB development mode (local replica set) — one process, one database.'
      : '[dev-mode] MongoDB development mode (MONGODB_URI/MONGODB_URL) — one process, one database.',
  )
}

const draftCollections: string[] = ['pages', 'posts', ...domainCollections]
/** Lists of drafts collections open with "All | Not live yet | Live" links and their counts. */
const withStateLinks = (collection: CollectionConfig): CollectionConfig =>
  draftCollections.includes(collection.slug)
    ? {
        ...collection,
        admin: {
          ...collection.admin,
          components: {
            ...collection.admin?.components,
            beforeListTable: [
              '@/admin/stateLinks',
              ...(collection.admin?.components?.beforeListTable ?? []),
            ],
          },
        },
      }
    : collection

// Fail startup on a partly-configured Redis cache (all-or-none, like media storage);
// with both variables unset the cache stays disabled and behaviour is unchanged.
assertPublishedIdSetCacheEnv()

export default buildConfig({
  admin: {
    components: {
      actions: ['@/admin/viewSite', '@/admin/headerHelp', '@/admin/accountMenu'],
      beforeNavLinks: ['@/admin/dashboard/NavLink'],
      afterNavLinks: ['@/admin/siteManagement/NavLink'],
      graphics: { Logo: '@/admin/graphics/Logo', Icon: '@/admin/graphics/Icon' },
      // The `BeforeLogin` component renders a message that you see while logging into your admin panel.
      // Feel free to delete this at any time. Simply remove the line below.
      beforeLogin: ['@/components/BeforeLogin'],
      afterLogin: ['@/admin/GoogleSignIn'],
      logout: { Button: '@/admin/logout' },
      views: {
        dashboard: { Component: '@/admin/dashboard' },
        howTo: { Component: '@/admin/howTo', path: '/how-to', exact: true },
        siteManagement: {
          Component: '@/admin/siteManagement',
          path: '/site-management',
          exact: true,
        },
        createFirstUser: {
          Component: '@/admin/createFirstUser',
          path: '/create-first-user',
          exact: true,
        },
        forgot: {
          Component: '@/admin/forgot',
          path: '/forgot',
          exact: true,
        },
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    user: Users.slug,
    livePreview: {
      breakpoints: [
        {
          label: 'Mobile',
          name: 'mobile',
          width: 375,
          height: 667,
        },
        {
          label: 'Tablet',
          name: 'tablet',
          width: 768,
          height: 1024,
        },
        {
          label: 'Desktop',
          name: 'desktop',
          width: 1440,
          height: 900,
        },
      ],
    },
  },
  // This config helps us configure global or default features that the other editors can inherit
  editor: defaultLexical,
  // Adapter selected once at process start (see mongoMode above).
  db: mongoMode
    ? mongooseAdapter({
        url: mongoURL ?? '',
        connectOptions: { serverSelectionTimeoutMS: 30000, socketTimeoutMS: 60000 },
      })
    : postgresAdapter({
        push: false,
        pool: databasePool(),
      }),
  folders: {
    collectionOverrides: [
      ({ collection }) => ({
        ...collection,
        admin: { ...collection.admin, group: 'Advanced', hidden: hiddenBelow('super_admin') },
      }),
    ],
  },
  collections: [
    // Order sets the order of the admin menu groups: Publish, Records, People & Offices, Site, Accounts.
    Pages,
    Posts,
    Activities,
    Documents,
    Issuances,
    Reports,
    AcademicYears,
    People,
    Offices,
    Organizations,
    Media,
    Categories,
    Users,
    AccessRequests,
  ].map(withStateLinks),
  cors: [getServerSideURL()].filter(Boolean),
  // Heading of Payload's no-access page, shown only to a signed-in account that lost access.
  // Payload's own labels use the admin word set ("Not live yet", "Live on the site").
  i18n: {
    translations: {
      en: {
        error: { unauthorizedAdmin: adminCopy.accountDisabled },
        general: { createNew: adminCopy.createNew, updatedAt: adminCopy.lastSaved },
        version: { draft: adminCopy.stateNotLive, published: adminCopy.statusPublished },
      },
    },
  },
  globals: [Header, Footer],
  email: emailAdapter(),
  graphQL: {
    disablePlaygroundInProduction: true,
  },
  plugins,
  secret: process.env.PAYLOAD_SECRET,
  sharp,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  jobs: {
    access: {
      queue: async ({ req }) => Boolean(await publishContent({ req })),
      cancel: async ({ req }) => Boolean(await publishContent({ req })),
      run: async ({ req }: { req: PayloadRequest }): Promise<boolean> => {
        if (req.user) return Boolean(await publishContent({ req }))

        const secret = process.env.CRON_SECRET
        if (!secret) return false

        const authHeader = req.headers.get('authorization')
        return authHeader === `Bearer ${secret}`
      },
    },
    tasks: [],
  },
}).then((config) => {
  installGoogleSessionEndpoints(config)
  // Payload appends this task during sanitization; replace its handler without registering a duplicate.
  const tasks = config.jobs.tasks?.filter(({ slug }) => slug === 'schedulePublish')
  if (tasks?.length !== 1) throw new Error('Expected one native publication task')
  tasks[0].handler = scheduledPublication
  // The native drawer and upcoming-schedule query persist string IDs in this JSON locator.
  tasks[0].inputSchema = tasks[0].inputSchema?.map((field) =>
    'name' in field && field.name === 'doc'
      ? {
          name: 'doc',
          type: 'group',
          fields: [
            {
              name: 'relationTo',
              type: 'select',
              options: ['pages', 'posts', ...domainCollections],
            },
            { name: 'value', type: 'text' },
          ],
        }
      : field,
  )
  tasks[0].inputSchema?.push(
    ...['accountID', 'documentID', 'versionID', 'appliedVersionID'].map((name) => ({
      name,
      // Dual-mode: numeric in Postgres mode (legacy int4 semantics), text in Mongo mode.
      type: (mongoMode ? 'text' : 'number') as never,
    })),
    ...['collection', 'versionHash', 'appliedVersionHash', 'timezone'].map((name) => ({
      name,
      type: 'text' as const,
    })),
  )
  return config
})
