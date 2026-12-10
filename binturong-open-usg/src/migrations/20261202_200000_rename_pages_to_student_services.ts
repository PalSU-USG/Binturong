import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Feature #9 Task3: rename Pages collection slug `pages` -> `student-services`.
// Reviewed migration; NOT executed against any shared database. Guards (IF EXISTS)
// keep hand-repaired or partly migrated databases from blocking. FK targets follow
// the renamed `student_services` table automatically; constraint names are renamed
// to match Payload's convention. Stored relationship columns (`pages_id` ->
// `student_services_id`) move with the renamed collection slug. Payload block
// tables (`pages_blocks_*`) and enums are intentionally left in place; see task
// scope. FK references named in `pages_rels`/`_pages_v_rels`/`pages_rels`-style
// link tables are renamed `*_pages_fk` -> `*_student_services_fk`.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE IF EXISTS "pages" RENAME TO "student_services";
  ALTER TABLE IF EXISTS "pages_rels" RENAME TO "student_services_rels";
  ALTER TABLE IF EXISTS "_pages_v" RENAME TO "_student_services_v";
  ALTER TABLE IF EXISTS "_pages_v_rels" RENAME TO "_student_services_v_rels";

  -- FK constraints on the renamed tables themselves
  ALTER TABLE IF EXISTS "student_services_rels" RENAME CONSTRAINT "pages_rels_parent_fk" TO "student_services_rels_parent_fk";
  ALTER TABLE IF EXISTS "student_services_rels" RENAME CONSTRAINT "pages_rels_pages_fk" TO "student_services_rels_student_services_fk";
  ALTER TABLE IF EXISTS "_student_services_v_rels" RENAME CONSTRAINT "_pages_v_rels_parent_fk" TO "_student_services_v_rels_parent_fk";
  ALTER TABLE IF EXISTS "_student_services_v_rels" RENAME CONSTRAINT "_pages_v_rels_pages_fk" TO "_student_services_v_rels_student_services_fk";
  ALTER TABLE IF EXISTS "_student_services_v" RENAME CONSTRAINT "_pages_v_parent_id_pages_id_fk" TO "_student_services_v_parent_id_student_services_id_fk";

  -- Relationship tables that reference the renamed collection
  ALTER TABLE IF EXISTS "redirects_rels" RENAME COLUMN "pages_id" TO "student_services_id";
  ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME COLUMN "pages_id" TO "student_services_id";
  ALTER TABLE IF EXISTS "header_rels" RENAME COLUMN "pages_id" TO "student_services_id";
  ALTER TABLE IF EXISTS "footer_rels" RENAME COLUMN "pages_id" TO "student_services_id";

  ALTER TABLE IF EXISTS "redirects_rels" RENAME CONSTRAINT "redirects_rels_pages_fk" TO "redirects_rels_student_services_fk";
  ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_pages_fk" TO "payload_locked_documents_rels_student_services_fk";
  ALTER TABLE IF EXISTS "header_rels" RENAME CONSTRAINT "header_rels_pages_fk" TO "header_rels_student_services_fk";
  ALTER TABLE IF EXISTS "footer_rels" RENAME CONSTRAINT "footer_rels_pages_fk" TO "footer_rels_student_services_fk";

  -- Indexes follow Payload's naming convention on the renamed tables/columns
  ALTER INDEX IF EXISTS "pages_rels_parent_idx" RENAME TO "student_services_rels_parent_idx";
  ALTER INDEX IF EXISTS "pages_rels_pages_id_idx" RENAME TO "student_services_rels_student_services_id_idx";
  ALTER INDEX IF EXISTS "pages_rels_order_idx" RENAME TO "student_services_rels_order_idx";
  ALTER INDEX IF EXISTS "pages_rels_path_idx" RENAME TO "student_services_rels_path_idx";
  ALTER INDEX IF EXISTS "_pages_v_rels_parent_idx" RENAME TO "_student_services_v_rels_parent_idx";
  ALTER INDEX IF EXISTS "_pages_v_rels_pages_id_idx" RENAME TO "_student_services_v_rels_student_services_id_idx";
  ALTER INDEX IF EXISTS "_pages_v_rels_order_idx" RENAME TO "_student_services_v_rels_order_idx";
  ALTER INDEX IF EXISTS "_pages_v_rels_path_idx" RENAME TO "_student_services_v_rels_path_idx";
  ALTER INDEX IF EXISTS "_pages_v_parent_idx" RENAME TO "_student_services_v_parent_idx";
  ALTER INDEX IF EXISTS "_pages_v_created_at_idx" RENAME TO "_student_services_v_created_at_idx";
  ALTER INDEX IF EXISTS "_pages_v_updated_at_idx" RENAME TO "_student_services_v_updated_at_idx";
  ALTER INDEX IF EXISTS "_pages_v_latest_idx" RENAME TO "_student_services_v_latest_idx";
  ALTER INDEX IF EXISTS "pages_slug_idx" RENAME TO "student_services_slug_idx";
  ALTER INDEX IF EXISTS "pages_updated_at_idx" RENAME TO "student_services_updated_at_idx";
  ALTER INDEX IF EXISTS "pages_created_at_idx" RENAME TO "student_services_created_at_idx";
  ALTER INDEX IF EXISTS "pages__status_idx" RENAME TO "student_services__status_idx";
  ALTER INDEX IF EXISTS "redirects_rels_pages_id_idx" RENAME TO "redirects_rels_student_services_id_idx";
  ALTER INDEX IF EXISTS "payload_locked_documents_rels_pages_id_idx" RENAME TO "payload_locked_documents_rels_student_services_id_idx";
  ALTER INDEX IF EXISTS "header_rels_pages_id_idx" RENAME TO "header_rels_student_services_id_idx";
  ALTER INDEX IF EXISTS "footer_rels_pages_id_idx" RENAME TO "footer_rels_student_services_id_idx";

  -- Version-status enum is named after the versions table
  DO $$ BEGIN
    ALTER TYPE "public"."enum__pages_v_version_status" RENAME TO "enum__student_services_v_version_status";
  EXCEPTION WHEN undefined_object THEN NULL; END $$;
  DO $$ BEGIN
    ALTER TYPE "public"."enum_pages_status" RENAME TO "enum_student_services_status";
  EXCEPTION WHEN undefined_object THEN NULL; END $$;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DO $$ BEGIN
    ALTER TYPE "public"."enum_student_services_status" RENAME TO "enum_pages_status";
  EXCEPTION WHEN undefined_object THEN NULL; END $$;
  DO $$ BEGIN
    ALTER TYPE "public"."enum__student_services_v_version_status" RENAME TO "enum__pages_v_version_status";
  EXCEPTION WHEN undefined_object THEN NULL; END $$;

  ALTER INDEX IF EXISTS "footer_rels_student_services_id_idx" RENAME TO "footer_rels_pages_id_idx";
  ALTER INDEX IF EXISTS "header_rels_student_services_id_idx" RENAME TO "header_rels_pages_id_idx";
  ALTER INDEX IF EXISTS "payload_locked_documents_rels_student_services_id_idx" RENAME TO "payload_locked_documents_rels_pages_id_idx";
  ALTER INDEX IF EXISTS "redirects_rels_student_services_id_idx" RENAME TO "redirects_rels_pages_id_idx";
  ALTER INDEX IF EXISTS "student_services__status_idx" RENAME TO "pages__status_idx";
  ALTER INDEX IF EXISTS "student_services_created_at_idx" RENAME TO "pages_created_at_idx";
  ALTER INDEX IF EXISTS "student_services_updated_at_idx" RENAME TO "pages_updated_at_idx";
  ALTER INDEX IF EXISTS "student_services_slug_idx" RENAME TO "pages_slug_idx";
  ALTER INDEX IF EXISTS "_student_services_v_latest_idx" RENAME TO "_pages_v_latest_idx";
  ALTER INDEX IF EXISTS "_student_services_v_updated_at_idx" RENAME TO "_pages_v_updated_at_idx";
  ALTER INDEX IF EXISTS "_student_services_v_created_at_idx" RENAME TO "_pages_v_created_at_idx";
  ALTER INDEX IF EXISTS "_student_services_v_parent_idx" RENAME TO "_pages_v_parent_idx";
  ALTER INDEX IF EXISTS "_student_services_v_rels_path_idx" RENAME TO "_pages_v_rels_path_idx";
  ALTER INDEX IF EXISTS "_student_services_v_rels_order_idx" RENAME TO "_pages_v_rels_order_idx";
  ALTER INDEX IF EXISTS "_student_services_v_rels_student_services_id_idx" RENAME TO "_pages_v_rels_pages_id_idx";
  ALTER INDEX IF EXISTS "_student_services_v_rels_parent_idx" RENAME TO "_pages_v_rels_parent_idx";
  ALTER INDEX IF EXISTS "student_services_rels_path_idx" RENAME TO "pages_rels_path_idx";
  ALTER INDEX IF EXISTS "student_services_rels_order_idx" RENAME TO "pages_rels_order_idx";
  ALTER INDEX IF EXISTS "student_services_rels_student_services_id_idx" RENAME TO "pages_rels_pages_id_idx";
  ALTER INDEX IF EXISTS "student_services_rels_parent_idx" RENAME TO "pages_rels_parent_idx";

  ALTER TABLE IF EXISTS "footer_rels" RENAME CONSTRAINT "footer_rels_student_services_fk" TO "footer_rels_pages_fk";
  ALTER TABLE IF EXISTS "header_rels" RENAME CONSTRAINT "header_rels_student_services_fk" TO "header_rels_pages_fk";
  ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_student_services_fk" TO "payload_locked_documents_rels_pages_fk";
  ALTER TABLE IF EXISTS "redirects_rels" RENAME CONSTRAINT "redirects_rels_student_services_fk" TO "redirects_rels_pages_fk";

  ALTER TABLE IF EXISTS "footer_rels" RENAME COLUMN "student_services_id" TO "pages_id";
  ALTER TABLE IF EXISTS "header_rels" RENAME COLUMN "student_services_id" TO "pages_id";
  ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME COLUMN "student_services_id" TO "pages_id";
  ALTER TABLE IF EXISTS "redirects_rels" RENAME COLUMN "student_services_id" TO "pages_id";

  ALTER TABLE IF EXISTS "_student_services_v" RENAME CONSTRAINT "_student_services_v_parent_id_student_services_id_fk" TO "_pages_v_parent_id_pages_id_fk";
  ALTER TABLE IF EXISTS "_student_services_v_rels" RENAME CONSTRAINT "_student_services_v_rels_student_services_fk" TO "_pages_v_rels_pages_fk";
  ALTER TABLE IF EXISTS "_student_services_v_rels" RENAME CONSTRAINT "_student_services_v_rels_parent_fk" TO "_pages_v_rels_parent_fk";
  ALTER TABLE IF EXISTS "student_services_rels" RENAME CONSTRAINT "student_services_rels_student_services_fk" TO "pages_rels_pages_fk";
  ALTER TABLE IF EXISTS "student_services_rels" RENAME CONSTRAINT "student_services_rels_parent_fk" TO "pages_rels_parent_fk";

  ALTER TABLE IF EXISTS "_student_services_v_rels" RENAME TO "_pages_v_rels";
  ALTER TABLE IF EXISTS "_student_services_v" RENAME TO "_pages_v";
  ALTER TABLE IF EXISTS "student_services_rels" RENAME TO "pages_rels";
  ALTER TABLE IF EXISTS "student_services" RENAME TO "pages";`)
}
