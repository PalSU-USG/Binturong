import type { Db } from 'mongodb'

export type MongoIndexPlanEntry = {
  collection: string
  keys: Record<string, number>
  options?: { unique?: boolean; sparse?: boolean }
}

export type MongoIndexReport = {
  dryRun: boolean
  created: string[]
  existing: string[]
  skipped: string[]
  duplicateSlugs: Record<string, { slug: string; count: number }[]>
}

export declare const INDEX_PLAN: readonly MongoIndexPlanEntry[]

export declare function findDuplicateSlugs(
  db: Db,
): Promise<Record<string, { slug: string; count: number }[]>>

export declare function ensureMongoIndexes(
  db: Db,
  options?: { dryRun?: boolean },
): Promise<MongoIndexReport>
