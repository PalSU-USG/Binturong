import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Feature #9 Task4: rename Posts collection slug `posts` -> `latest-updates`.
// Reviewed migration; NOT executed against any shared database. Guards (IF EXISTS)
// keep hand-repaired or partly migrated databases from blocking. FK targets follow
// the renamed `latest_updates` table automatically; constraint names are renamed
// to match Payload's convention. Stored relationship columns (`posts_id` ->
// `latest_updates_id`) move with the renamed collection slug.
// Version tables (`_posts_v`, `_posts_v_rels`) and their link columns are also renamed.
// Version-status enums are renamed after the versions tables.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE IF EXISTS "posts" RENAME TO "latest_updates";
   ALTER TABLE IF EXISTS "posts_rels" RENAME TO "latest_updates_rels";
   ALTER TABLE IF EXISTS "_posts_v" RENAME TO "_latest_updates_v";
   ALTER TABLE IF EXISTS "_posts_v_rels" RENAME TO "_latest_updates_v_rels";
   ALTER TABLE IF EXISTS "posts_populated_authors" RENAME TO "latest_updates_populated_authors";
   ALTER TABLE IF EXISTS "_posts_v_version_populated_authors" RENAME TO "_latest_updates_v_version_populated_authors";

   -- FK constraints on the renamed tables themselves
   ALTER TABLE IF EXISTS "latest_updates" RENAME CONSTRAINT "posts_hero_image_id_media_id_fk" TO "latest_updates_hero_image_id_media_id_fk";
   ALTER TABLE IF EXISTS "latest_updates" RENAME CONSTRAINT "posts_meta_image_id_media_id_fk" TO "latest_updates_meta_image_id_media_id_fk";
   ALTER TABLE IF EXISTS "latest_updates_rels" RENAME CONSTRAINT "posts_rels_parent_fk" TO "latest_updates_rels_parent_fk";
   ALTER TABLE IF EXISTS "latest_updates_rels" RENAME CONSTRAINT "posts_rels_posts_fk" TO "latest_updates_rels_latest_updates_fk";
   ALTER TABLE IF EXISTS "_latest_updates_v" RENAME CONSTRAINT "_posts_v_parent_id_posts_id_fk" TO "_latest_updates_v_parent_id_latest_updates_id_fk";
   ALTER TABLE IF EXISTS "_latest_updates_v_rels" RENAME CONSTRAINT "_posts_v_rels_parent_fk" TO "_latest_updates_v_rels_parent_fk";
   ALTER TABLE IF EXISTS "_latest_updates_v_rels" RENAME CONSTRAINT "_posts_v_rels_posts_fk" TO "_latest_updates_v_rels_latest_updates_fk";

   -- Relationship tables that reference the renamed collection
   ALTER TABLE IF EXISTS "pages_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "student_services_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "_pages_v_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "_student_services_v_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "latest_updates_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "_latest_updates_v_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "search_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "redirects_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "header_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "footer_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "issuances_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "_issuances_v_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "reports_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "_reports_v_rels" RENAME COLUMN "posts_id" TO "latest_updates_id";
   ALTER TABLE IF EXISTS "posts_populated_authors" RENAME COLUMN "posts_id" TO "latest_updates_id";

   ALTER TABLE IF EXISTS "issuances_rels" RENAME CONSTRAINT "issuances_rels_posts_fk" TO "issuances_rels_latest_updates_fk";
   ALTER TABLE IF EXISTS "_issuances_v_rels" RENAME CONSTRAINT "_issuances_v_rels_posts_fk" TO "_issuances_v_rels_latest_updates_fk";
   ALTER TABLE IF EXISTS "reports_rels" RENAME CONSTRAINT "reports_rels_posts_fk" TO "reports_rels_latest_updates_fk";
   ALTER TABLE IF EXISTS "_reports_v_rels" RENAME CONSTRAINT "_reports_v_rels_posts_fk" TO "_reports_v_rels_latest_updates_fk";

   ALTER TABLE IF EXISTS "pages_rels" RENAME CONSTRAINT "pages_rels_posts_fk" TO "pages_rels_latest_updates_fk";
   ALTER TABLE IF EXISTS "student_services_rels" RENAME CONSTRAINT "pages_rels_posts_fk" TO "student_services_rels_latest_updates_fk";
   ALTER TABLE IF EXISTS "_pages_v_rels" RENAME CONSTRAINT "_pages_v_rels_posts_fk" TO "_pages_v_rels_latest_updates_fk";
   ALTER TABLE IF EXISTS "_student_services_v_rels" RENAME CONSTRAINT "_pages_v_rels_posts_fk" TO "_student_services_v_rels_latest_updates_fk";
   ALTER TABLE IF EXISTS "search_rels" RENAME CONSTRAINT "search_rels_posts_fk" TO "search_rels_latest_updates_fk";
   ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_posts_fk" TO "payload_locked_documents_rels_latest_updates_fk";
   ALTER TABLE IF EXISTS "redirects_rels" RENAME CONSTRAINT "redirects_rels_posts_fk" TO "redirects_rels_latest_updates_fk";
   ALTER TABLE IF EXISTS "header_rels" RENAME CONSTRAINT "header_rels_posts_fk" TO "header_rels_latest_updates_fk";
   ALTER TABLE IF EXISTS "footer_rels" RENAME CONSTRAINT "footer_rels_posts_fk" TO "footer_rels_latest_updates_fk";

   -- Indexes follow Payload's naming convention on the renamed tables/columns
   ALTER INDEX IF EXISTS "posts_slug_idx" RENAME TO "latest_updates_slug_idx";
   ALTER INDEX IF EXISTS "posts_updated_at_idx" RENAME TO "latest_updates_updated_at_idx";
   ALTER INDEX IF EXISTS "posts_created_at_idx" RENAME TO "latest_updates_created_at_idx";
   ALTER INDEX IF EXISTS "posts__status_idx" RENAME TO "latest_updates__status_idx";
   ALTER INDEX IF EXISTS "posts_hero_image_idx" RENAME TO "latest_updates_hero_image_idx";
   ALTER INDEX IF EXISTS "posts_meta_meta_image_idx" RENAME TO "latest_updates_meta_meta_image_idx";
   ALTER INDEX IF EXISTS "posts_rels_order_idx" RENAME TO "latest_updates_rels_order_idx";
   ALTER INDEX IF EXISTS "posts_rels_parent_idx" RENAME TO "latest_updates_rels_parent_idx";
   ALTER INDEX IF EXISTS "posts_rels_path_idx" RENAME TO "latest_updates_rels_path_idx";
   ALTER INDEX IF EXISTS "posts_rels_posts_id_idx" RENAME TO "latest_updates_rels_latest_updates_id_idx";
   ALTER INDEX IF EXISTS "posts_rels_categories_id_idx" RENAME TO "latest_updates_rels_categories_id_idx";
   ALTER INDEX IF EXISTS "posts_rels_users_id_idx" RENAME TO "latest_updates_rels_users_id_idx";
   ALTER INDEX IF EXISTS "_posts_v_parent_idx" RENAME TO "_latest_updates_v_parent_idx";
   ALTER INDEX IF EXISTS "_posts_v_created_at_idx" RENAME TO "_latest_updates_v_created_at_idx";
   ALTER INDEX IF EXISTS "_posts_v_updated_at_idx" RENAME TO "_latest_updates_v_updated_at_idx";
   ALTER INDEX IF EXISTS "_posts_v_latest_idx" RENAME TO "_latest_updates_v_latest_idx";
   ALTER INDEX IF EXISTS "_posts_v_autosave_idx" RENAME TO "_latest_updates_v_autosave_idx";
   ALTER INDEX IF EXISTS "_posts_v_rels_order_idx" RENAME TO "_latest_updates_v_rels_order_idx";
   ALTER INDEX IF EXISTS "_posts_v_rels_parent_idx" RENAME TO "_latest_updates_v_rels_parent_idx";
   ALTER INDEX IF EXISTS "_posts_v_rels_path_idx" RENAME TO "_latest_updates_v_rels_path_idx";
   ALTER INDEX IF EXISTS "_posts_v_rels_posts_id_idx" RENAME TO "_latest_updates_v_rels_latest_updates_id_idx";
   ALTER INDEX IF EXISTS "_posts_v_version_hero_image_idx" RENAME TO "_latest_updates_v_version_hero_image_idx";
   ALTER INDEX IF EXISTS "_posts_v_version_meta_version_meta_image_idx" RENAME TO "_latest_updates_v_version_meta_version_meta_image_idx";
   ALTER INDEX IF EXISTS "_posts_v_version_version_slug_idx" RENAME TO "_latest_updates_v_version_version_slug_idx";
   ALTER INDEX IF EXISTS "_posts_v_version_version_updated_at_idx" RENAME TO "_latest_updates_v_version_version_updated_at_idx";
   ALTER INDEX IF EXISTS "_posts_v_version_version_created_at_idx" RENAME TO "_latest_updates_v_version_version_created_at_idx";
   ALTER INDEX IF EXISTS "_posts_v_version_version__status_idx" RENAME TO "_latest_updates_v_version_version__status_idx";
   ALTER INDEX IF EXISTS "_posts_v_version_version_created_at_idx" RENAME TO "_latest_updates_v_version_version_created_at_idx";
   ALTER INDEX IF EXISTS "_posts_v_populated_authors_order_idx" RENAME TO "_latest_updates_v_populated_authors_order_idx";
   ALTER INDEX IF EXISTS "_posts_v_populated_authors_parent_id_idx" RENAME TO "_latest_updates_v_populated_authors_parent_id_idx";
   ALTER INDEX IF EXISTS "posts_populated_authors_order_idx" RENAME TO "latest_updates_populated_authors_order_idx";
   ALTER INDEX IF EXISTS "posts_populated_authors_parent_id_idx" RENAME TO "latest_updates_populated_authors_parent_id_idx";
   ALTER INDEX IF EXISTS "pages_rels_posts_id_idx" RENAME TO "pages_rels_latest_updates_id_idx";
   ALTER INDEX IF EXISTS "_pages_v_rels_posts_id_idx" RENAME TO "_pages_v_rels_latest_updates_id_idx";
   ALTER INDEX IF EXISTS "redirects_rels_posts_id_idx" RENAME TO "redirects_rels_latest_updates_id_idx";
   ALTER INDEX IF EXISTS "search_rels_posts_id_idx" RENAME TO "search_rels_latest_updates_id_idx";
   ALTER INDEX IF EXISTS "payload_locked_documents_rels_posts_id_idx" RENAME TO "payload_locked_documents_rels_latest_updates_id_idx";
   ALTER INDEX IF EXISTS "header_rels_posts_id_idx" RENAME TO "header_rels_latest_updates_id_idx";
   ALTER INDEX IF EXISTS "footer_rels_posts_id_idx" RENAME TO "footer_rels_latest_updates_id_idx";

   -- Version-status enum is named after the versions table
   DO $$ BEGIN
     ALTER TYPE "public"."enum__posts_v_version_status" RENAME TO "enum__latest_updates_v_version_status";
   EXCEPTION WHEN undefined_object THEN NULL; END $$;
   DO $$ BEGIN
     ALTER TYPE "public"."enum_posts_status" RENAME TO "enum_latest_updates_status";
   EXCEPTION WHEN undefined_object THEN NULL; END $$;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DO $$ BEGIN
     ALTER TYPE "public"."enum_latest_updates_status" RENAME TO "enum_posts_status";
   EXCEPTION WHEN undefined_object THEN NULL; END $$;
   DO $$ BEGIN
     ALTER TYPE "public"."enum__latest_updates_v_version_status" RENAME TO "enum__posts_v_version_status";
   EXCEPTION WHEN undefined_object THEN NULL; END $$;

   ALTER INDEX IF EXISTS "footer_rels_latest_updates_id_idx" RENAME TO "footer_rels_posts_id_idx";
   ALTER INDEX IF EXISTS "header_rels_latest_updates_id_idx" RENAME TO "header_rels_posts_id_idx";
   ALTER INDEX IF EXISTS "payload_locked_documents_rels_latest_updates_id_idx" RENAME TO "payload_locked_documents_rels_posts_id_idx";
   ALTER INDEX IF EXISTS "search_rels_latest_updates_id_idx" RENAME TO "search_rels_posts_id_idx";
   ALTER INDEX IF EXISTS "redirects_rels_latest_updates_id_idx" RENAME TO "redirects_rels_posts_id_idx";
   ALTER INDEX IF EXISTS "_pages_v_rels_latest_updates_id_idx" RENAME TO "_pages_v_rels_posts_id_idx";
   ALTER INDEX IF EXISTS "pages_rels_latest_updates_id_idx" RENAME TO "pages_rels_posts_id_idx";
   ALTER INDEX IF EXISTS "latest_updates_populated_authors_parent_id_idx" RENAME TO "posts_populated_authors_parent_id_idx";
   ALTER INDEX IF EXISTS "latest_updates_populated_authors_order_idx" RENAME TO "posts_populated_authors_order_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_populated_authors_parent_id_idx" RENAME TO "_posts_v_populated_authors_parent_id_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_populated_authors_order_idx" RENAME TO "_posts_v_populated_authors_order_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_version_version__status_idx" RENAME TO "_posts_v_version_version__status_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_version_version_created_at_idx" RENAME TO "_posts_v_version_version_created_at_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_version_version_updated_at_idx" RENAME TO "_posts_v_version_version_updated_at_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_version_version_slug_idx" RENAME TO "_posts_v_version_version_slug_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_version_meta_version_meta_image_idx" RENAME TO "_posts_v_version_meta_version_meta_image_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_version_hero_image_idx" RENAME TO "_posts_v_version_hero_image_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_rels_latest_updates_id_idx" RENAME TO "_posts_v_rels_posts_id_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_rels_path_idx" RENAME TO "_posts_v_rels_path_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_rels_parent_idx" RENAME TO "_posts_v_rels_parent_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_rels_order_idx" RENAME TO "_posts_v_rels_order_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_autosave_idx" RENAME TO "_posts_v_autosave_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_latest_idx" RENAME TO "_posts_v_latest_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_updated_at_idx" RENAME TO "_posts_v_updated_at_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_created_at_idx" RENAME TO "_posts_v_created_at_idx";
   ALTER INDEX IF EXISTS "_latest_updates_v_parent_idx" RENAME TO "_posts_v_parent_idx";
   ALTER INDEX IF EXISTS "latest_updates_rels_users_id_idx" RENAME TO "posts_rels_users_id_idx";
   ALTER INDEX IF EXISTS "latest_updates_rels_categories_id_idx" RENAME TO "posts_rels_categories_id_idx";
   ALTER INDEX IF EXISTS "latest_updates_rels_latest_updates_id_idx" RENAME TO "posts_rels_posts_id_idx";
   ALTER INDEX IF EXISTS "latest_updates_rels_path_idx" RENAME TO "posts_rels_path_idx";
   ALTER INDEX IF EXISTS "latest_updates_rels_parent_idx" RENAME TO "posts_rels_parent_idx";
   ALTER INDEX IF EXISTS "latest_updates_rels_order_idx" RENAME TO "posts_rels_order_idx";
   ALTER INDEX IF EXISTS "latest_updates_meta_meta_image_idx" RENAME TO "posts_meta_meta_image_idx";
   ALTER INDEX IF EXISTS "latest_updates_hero_image_idx" RENAME TO "posts_hero_image_idx";
   ALTER INDEX IF EXISTS "latest_updates__status_idx" RENAME TO "posts__status_idx";
   ALTER INDEX IF EXISTS "latest_updates_created_at_idx" RENAME TO "posts_created_at_idx";
   ALTER INDEX IF EXISTS "latest_updates_updated_at_idx" RENAME TO "posts_updated_at_idx";
   ALTER INDEX IF EXISTS "latest_updates_slug_idx" RENAME TO "posts_slug_idx";

   ALTER TABLE IF EXISTS "footer_rels" RENAME CONSTRAINT "footer_rels_latest_updates_fk" TO "footer_rels_posts_fk";
   ALTER TABLE IF EXISTS "header_rels" RENAME CONSTRAINT "header_rels_latest_updates_fk" TO "header_rels_posts_fk";
   ALTER TABLE IF EXISTS "redirects_rels" RENAME CONSTRAINT "redirects_rels_latest_updates_fk" TO "redirects_rels_posts_fk";
   ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_latest_updates_fk" TO "payload_locked_documents_rels_posts_fk";
   ALTER TABLE IF EXISTS "search_rels" RENAME CONSTRAINT "search_rels_latest_updates_fk" TO "search_rels_posts_fk";
   ALTER TABLE IF EXISTS "_latest_updates_v_rels" RENAME CONSTRAINT "_latest_updates_v_rels_latest_updates_fk" TO "_posts_v_rels_posts_fk";
   ALTER TABLE IF EXISTS "_issuances_v_rels" RENAME CONSTRAINT "_issuances_v_rels_latest_updates_fk" TO "_issuances_v_rels_posts_fk";
   ALTER TABLE IF EXISTS "_reports_v_rels" RENAME CONSTRAINT "_reports_v_rels_latest_updates_fk" TO "_reports_v_rels_posts_fk";
   ALTER TABLE IF EXISTS "issuances_rels" RENAME CONSTRAINT "issuances_rels_latest_updates_fk" TO "issuances_rels_posts_fk";
   ALTER TABLE IF EXISTS "reports_rels" RENAME CONSTRAINT "reports_rels_latest_updates_fk" TO "reports_rels_posts_fk";
   ALTER TABLE IF EXISTS "_latest_updates_v_rels" RENAME CONSTRAINT "_latest_updates_v_rels_parent_fk" TO "_posts_v_rels_parent_fk";
   ALTER TABLE IF EXISTS "_latest_updates_v" RENAME CONSTRAINT "_latest_updates_v_parent_id_latest_updates_id_fk" TO "_posts_v_parent_id_posts_id_fk";
   ALTER TABLE IF EXISTS "latest_updates_rels" RENAME CONSTRAINT "latest_updates_rels_latest_updates_fk" TO "posts_rels_posts_fk";
   ALTER TABLE IF EXISTS "latest_updates_rels" RENAME CONSTRAINT "latest_updates_rels_parent_fk" TO "posts_rels_parent_fk";
   ALTER TABLE IF EXISTS "latest_updates" RENAME CONSTRAINT "latest_updates_meta_image_id_media_id_fk" TO "posts_meta_image_id_media_id_fk";
   ALTER TABLE IF EXISTS "latest_updates" RENAME CONSTRAINT "latest_updates_hero_image_id_media_id_fk" TO "posts_hero_image_id_media_id_fk";

   ALTER TABLE IF EXISTS "footer_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "header_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "redirects_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "search_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "_latest_updates_v_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "latest_updates_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "_pages_v_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "pages_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "_issuances_v_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "_reports_v_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "issuances_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "reports_rels" RENAME COLUMN "latest_updates_id" TO "posts_id";
   ALTER TABLE IF EXISTS "latest_updates_populated_authors" RENAME COLUMN "latest_updates_id" TO "posts_id";

   ALTER TABLE IF EXISTS "_latest_updates_v_rels" RENAME TO "_posts_v_rels";
   ALTER TABLE IF EXISTS "_latest_updates_v" RENAME TO "_posts_v";
   ALTER TABLE IF EXISTS "_latest_updates_v_version_populated_authors" RENAME TO "_posts_v_version_populated_authors";
   ALTER TABLE IF EXISTS "latest_updates_populated_authors" RENAME TO "posts_populated_authors";
   ALTER TABLE IF EXISTS "latest_updates_rels" RENAME TO "posts_rels";
   ALTER TABLE IF EXISTS "latest_updates" RENAME TO "posts";`)
}
