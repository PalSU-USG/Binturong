// Mongo collections and migrated Postgres tables use the renamed names;
// legacy Postgres previews keep the historical slug-based names unless opted in.
// Mirrors the mongoMode predicate in payload.config.ts.
export const renamedDbName = (name: string): string | undefined => {
  const payloadDB = process.env.PAYLOAD_DB?.trim().toLowerCase()
  const mongoMode =
    payloadDB === 'mongodb' ||
    (payloadDB !== 'postgres' &&
      Boolean(process.env.VERCEL_ENV) &&
      Boolean(process.env.MONGODB_URI?.trim()))
  return mongoMode || process.env.PAYLOAD_USE_RENAMED_TABLES === '1'
    ? name
    : undefined
}
