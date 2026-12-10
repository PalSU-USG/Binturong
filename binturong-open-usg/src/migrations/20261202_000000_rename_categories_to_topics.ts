import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Feature #9 Task1: rename Categories collection slug `categories` -> `topics`.
// Reviewed migration; NOT executed against any shared database. Guards (IF EXISTS)
// keep hand-repaired or partly migrated databases from blocking. Tables named in
// the task (`categories_rels`, `_categories_v`) do not exist in the current
// schema (Categories is not versioned and has no self-relationship table) but
// are renamed defensively. FK targets follow the renamed `topics` table
// automatically; constraint names are renamed to match Payload's convention.
// Stored relationship FKs (`categories_id` -> `topics_id`) move with the renamed table.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE IF EXISTS "categories" RENAME TO "topics";
  ALTER TABLE IF EXISTS "categories_breadcrumbs" RENAME TO "topics_breadcrumbs";
  ALTER TABLE IF EXISTS "categories_rels" RENAME TO "topics_rels";
  ALTER TABLE IF EXISTS "_categories_v" RENAME TO "_topics_v";

  ALTER TABLE IF EXISTS "pages_rels" RENAME COLUMN "categories_id" TO "topics_id";
  ALTER TABLE IF EXISTS "_pages_v_rels" RENAME COLUMN "categories_id" TO "topics_id";
  ALTER TABLE IF EXISTS "posts_rels" RENAME COLUMN "categories_id" TO "topics_id";
  ALTER TABLE IF EXISTS "_posts_v_rels" RENAME COLUMN "categories_id" TO "topics_id";
  ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME COLUMN "categories_id" TO "topics_id";

  ALTER TABLE IF EXISTS "pages_rels" RENAME CONSTRAINT "pages_rels_categories_fk" TO "pages_rels_topics_fk";
  ALTER TABLE IF EXISTS "_pages_v_rels" RENAME CONSTRAINT "_pages_v_rels_categories_fk" TO "_pages_v_rels_topics_fk";
  ALTER TABLE IF EXISTS "posts_rels" RENAME CONSTRAINT "posts_rels_categories_fk" TO "posts_rels_topics_fk";
  ALTER TABLE IF EXISTS "_posts_v_rels" RENAME CONSTRAINT "_posts_v_rels_categories_fk" TO "_posts_v_rels_topics_fk";
  ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_categories_fk" TO "payload_locked_documents_rels_topics_fk";
  ALTER TABLE IF EXISTS "topics_breadcrumbs" RENAME CONSTRAINT "categories_breadcrumbs_doc_id_categories_id_fk" TO "topics_breadcrumbs_doc_id_topics_id_fk";
  ALTER TABLE IF EXISTS "topics_breadcrumbs" RENAME CONSTRAINT "categories_breadcrumbs_parent_id_fk" TO "topics_breadcrumbs_parent_id_fk";
  ALTER TABLE IF EXISTS "topics" RENAME CONSTRAINT "categories_parent_id_categories_id_fk" TO "topics_parent_id_topics_id_fk";

  ALTER INDEX IF EXISTS "categories_slug_idx" RENAME TO "topics_slug_idx";
  ALTER INDEX IF EXISTS "categories_parent_idx" RENAME TO "topics_parent_idx";
  ALTER INDEX IF EXISTS "categories_updated_at_idx" RENAME TO "topics_updated_at_idx";
  ALTER INDEX IF EXISTS "categories_created_at_idx" RENAME TO "topics_created_at_idx";
  ALTER INDEX IF EXISTS "categories_breadcrumbs_order_idx" RENAME TO "topics_breadcrumbs_order_idx";
  ALTER INDEX IF EXISTS "categories_breadcrumbs_parent_id_idx" RENAME TO "topics_breadcrumbs_parent_id_idx";
  ALTER INDEX IF EXISTS "categories_breadcrumbs_doc_idx" RENAME TO "topics_breadcrumbs_doc_idx";
  ALTER INDEX IF EXISTS "pages_rels_categories_id_idx" RENAME TO "pages_rels_topics_id_idx";
  ALTER INDEX IF EXISTS "_pages_v_rels_categories_id_idx" RENAME TO "_pages_v_rels_topics_id_idx";
  ALTER INDEX IF EXISTS "posts_rels_categories_id_idx" RENAME TO "posts_rels_topics_id_idx";
  ALTER INDEX IF EXISTS "_posts_v_rels_categories_id_idx" RENAME TO "_posts_v_rels_topics_id_idx";
  ALTER INDEX IF EXISTS "payload_locked_documents_rels_categories_id_idx" RENAME TO "payload_locked_documents_rels_topics_id_idx";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER INDEX IF EXISTS "payload_locked_documents_rels_topics_id_idx" RENAME TO "payload_locked_documents_rels_categories_id_idx";
  ALTER INDEX IF EXISTS "_posts_v_rels_topics_id_idx" RENAME TO "_posts_v_rels_categories_id_idx";
  ALTER INDEX IF EXISTS "posts_rels_topics_id_idx" RENAME TO "posts_rels_categories_id_idx";
  ALTER INDEX IF EXISTS "_pages_v_rels_topics_id_idx" RENAME TO "_pages_v_rels_categories_id_idx";
  ALTER INDEX IF EXISTS "pages_rels_topics_id_idx" RENAME TO "pages_rels_categories_id_idx";
  ALTER INDEX IF EXISTS "topics_breadcrumbs_doc_idx" RENAME TO "categories_breadcrumbs_doc_idx";
  ALTER INDEX IF EXISTS "topics_breadcrumbs_parent_id_idx" RENAME TO "categories_breadcrumbs_parent_id_idx";
  ALTER INDEX IF EXISTS "topics_breadcrumbs_order_idx" RENAME TO "categories_breadcrumbs_order_idx";
  ALTER INDEX IF EXISTS "topics_created_at_idx" RENAME TO "categories_created_at_idx";
  ALTER INDEX IF EXISTS "topics_updated_at_idx" RENAME TO "categories_updated_at_idx";
  ALTER INDEX IF EXISTS "topics_parent_idx" RENAME TO "categories_parent_idx";
  ALTER INDEX IF EXISTS "topics_slug_idx" RENAME TO "categories_slug_idx";

  ALTER TABLE IF EXISTS "topics" RENAME CONSTRAINT "topics_parent_id_topics_id_fk" TO "categories_parent_id_categories_id_fk";
  ALTER TABLE IF EXISTS "topics_breadcrumbs" RENAME CONSTRAINT "topics_breadcrumbs_parent_id_fk" TO "categories_breadcrumbs_parent_id_fk";
  ALTER TABLE IF EXISTS "topics_breadcrumbs" RENAME CONSTRAINT "topics_breadcrumbs_doc_id_topics_id_fk" TO "categories_breadcrumbs_doc_id_categories_id_fk";
  ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_topics_fk" TO "payload_locked_documents_rels_categories_fk";
  ALTER TABLE IF EXISTS "_posts_v_rels" RENAME CONSTRAINT "_posts_v_rels_topics_fk" TO "_posts_v_rels_categories_fk";
  ALTER TABLE IF EXISTS "posts_rels" RENAME CONSTRAINT "posts_rels_topics_fk" TO "posts_rels_categories_fk";
  ALTER TABLE IF EXISTS "_pages_v_rels" RENAME CONSTRAINT "_pages_v_rels_topics_fk" TO "_pages_v_rels_categories_fk";
  ALTER TABLE IF EXISTS "pages_rels" RENAME CONSTRAINT "pages_rels_topics_fk" TO "pages_rels_categories_fk";

  ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME COLUMN "topics_id" TO "categories_id";
  ALTER TABLE IF EXISTS "_posts_v_rels" RENAME COLUMN "topics_id" TO "categories_id";
  ALTER TABLE IF EXISTS "posts_rels" RENAME COLUMN "topics_id" TO "categories_id";
  ALTER TABLE IF EXISTS "_pages_v_rels" RENAME COLUMN "topics_id" TO "categories_id";
  ALTER TABLE IF EXISTS "pages_rels" RENAME COLUMN "topics_id" TO "categories_id";

  ALTER TABLE IF EXISTS "_topics_v" RENAME TO "_categories_v";
  ALTER TABLE IF EXISTS "topics_rels" RENAME TO "categories_rels";
  ALTER TABLE IF EXISTS "topics_breadcrumbs" RENAME TO "categories_breadcrumbs";
  ALTER TABLE IF EXISTS "topics" RENAME TO "categories";`)
}
