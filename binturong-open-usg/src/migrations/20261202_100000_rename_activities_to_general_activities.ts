import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Feature #9 Task2: rename Activities collection slug `activities` -> `general-activities`.
// Reviewed migration; NOT executed against any shared database. Guards (IF EXISTS)
// keep hand-repaired or partly migrated databases from blocking. Tables named in
// the task (`activities_rels`, `_activities_v` + `_activities_v_rels`) that do not
// exist in the current schema are renamed defensively. FK targets follow the
// renamed `general_activities` table automatically; constraint names are renamed
// to match Payload's convention. Stored relationship columns (`activities_id`
// -> `general_activities_id`) move with the renamed collection slug.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE IF EXISTS "activities" RENAME TO "general_activities";
  ALTER TABLE IF EXISTS "activities_rels" RENAME TO "general_activities_rels";
  ALTER TABLE IF EXISTS "_activities_v" RENAME TO "_general_activities_v";
  ALTER TABLE IF EXISTS "_activities_v_rels" RENAME TO "_general_activities_v_rels";

  -- FK constraints on the renamed tables themselves
  ALTER TABLE IF EXISTS "general_activities" RENAME CONSTRAINT "activities_organization_id_organizations_id_fk" TO "general_activities_organization_id_organizations_id_fk";
  ALTER TABLE IF EXISTS "general_activities" RENAME CONSTRAINT "activities_academic_year_id_academic_years_id_fk" TO "general_activities_academic_year_id_academic_years_id_fk";
  ALTER TABLE IF EXISTS "_general_activities_v" RENAME CONSTRAINT "_activities_v_parent_id_activities_id_fk" TO "_general_activities_v_parent_id_general_activities_id_fk";
  ALTER TABLE IF EXISTS "_general_activities_v" RENAME CONSTRAINT "_activities_v_version_organization_id_organizations_id_fk" TO "_general_activities_v_version_organization_id_organizations_id_fk";
  ALTER TABLE IF EXISTS "_general_activities_v" RENAME CONSTRAINT "_activities_v_version_academic_year_id_academic_years_id_fk" TO "_general_activities_v_version_academic_year_id_academic_years_id_fk";
  ALTER TABLE IF EXISTS "general_activities_rels" RENAME CONSTRAINT "activities_rels_parent_id_fk" TO "general_activities_rels_parent_id_fk";
  ALTER TABLE IF EXISTS "_general_activities_v_rels" RENAME CONSTRAINT "_activities_v_rels_parent_id_fk" TO "_general_activities_v_rels_parent_id_fk";

  -- Relationship tables that reference the renamed collection
  ALTER TABLE IF EXISTS "issuances_rels" RENAME COLUMN "activities_id" TO "general_activities_id";
  ALTER TABLE IF EXISTS "_issuances_v_rels" RENAME COLUMN "activities_id" TO "general_activities_id";
  ALTER TABLE IF EXISTS "reports_rels" RENAME COLUMN "activities_id" TO "general_activities_id";
  ALTER TABLE IF EXISTS "_reports_v_rels" RENAME COLUMN "activities_id" TO "general_activities_id";
  ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME COLUMN "activities_id" TO "general_activities_id";

  ALTER TABLE IF EXISTS "issuances_rels" RENAME CONSTRAINT "issuances_rels_activities_fk" TO "issuances_rels_general_activities_fk";
  ALTER TABLE IF EXISTS "_issuances_v_rels" RENAME CONSTRAINT "_issuances_v_rels_activities_fk" TO "_issuances_v_rels_general_activities_fk";
  ALTER TABLE IF EXISTS "reports_rels" RENAME CONSTRAINT "reports_rels_activities_fk" TO "reports_rels_general_activities_fk";
  ALTER TABLE IF EXISTS "_reports_v_rels" RENAME CONSTRAINT "_reports_v_rels_activities_fk" TO "_reports_v_rels_general_activities_fk";
  ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_activities_fk" TO "payload_locked_documents_rels_general_activities_fk";

  -- Indexes follow Payload's naming convention on the renamed tables/columns
  ALTER INDEX IF EXISTS "activities_organization_idx" RENAME TO "general_activities_organization_idx";
  ALTER INDEX IF EXISTS "activities_academic_year_idx" RENAME TO "general_activities_academic_year_idx";
  ALTER INDEX IF EXISTS "activities_slug_idx" RENAME TO "general_activities_slug_idx";
  ALTER INDEX IF EXISTS "activities_updated_at_idx" RENAME TO "general_activities_updated_at_idx";
  ALTER INDEX IF EXISTS "activities_created_at_idx" RENAME TO "general_activities_created_at_idx";
  ALTER INDEX IF EXISTS "activities__status_idx" RENAME TO "general_activities__status_idx";
  ALTER INDEX IF EXISTS "_activities_v_parent_idx" RENAME TO "_general_activities_v_parent_idx";
  ALTER INDEX IF EXISTS "_activities_v_version_version_organization_idx" RENAME TO "_general_activities_v_version_version_organization_idx";
  ALTER INDEX IF EXISTS "_activities_v_version_version_academic_year_idx" RENAME TO "_general_activities_v_version_version_academic_year_idx";
  ALTER INDEX IF EXISTS "_activities_v_version_version_slug_idx" RENAME TO "_general_activities_v_version_version_slug_idx";
  ALTER INDEX IF EXISTS "_activities_v_version_version_updated_at_idx" RENAME TO "_general_activities_v_version_version_updated_at_idx";
  ALTER INDEX IF EXISTS "_activities_v_version_version_created_at_idx" RENAME TO "_general_activities_v_version_version_created_at_idx";
  ALTER INDEX IF EXISTS "_activities_v_version_version__status_idx" RENAME TO "_general_activities_v_version_version__status_idx";
  ALTER INDEX IF EXISTS "_activities_v_created_at_idx" RENAME TO "_general_activities_v_created_at_idx";
  ALTER INDEX IF EXISTS "_activities_v_updated_at_idx" RENAME TO "_general_activities_v_updated_at_idx";
  ALTER INDEX IF EXISTS "_activities_v_latest_idx" RENAME TO "_general_activities_v_latest_idx";
  ALTER INDEX IF EXISTS "issuances_rels_activities_id_idx" RENAME TO "issuances_rels_general_activities_id_idx";
  ALTER INDEX IF EXISTS "_issuances_v_rels_activities_id_idx" RENAME TO "_issuances_v_rels_general_activities_id_idx";
  ALTER INDEX IF EXISTS "reports_rels_activities_id_idx" RENAME TO "reports_rels_general_activities_id_idx";
  ALTER INDEX IF EXISTS "_reports_v_rels_activities_id_idx" RENAME TO "_reports_v_rels_general_activities_id_idx";
  ALTER INDEX IF EXISTS "payload_locked_documents_rels_activities_id_idx" RENAME TO "payload_locked_documents_rels_general_activities_id_idx";

  -- Version-status enum is named after the versions table
  DO $$ BEGIN
    ALTER TYPE "public"."enum__activities_v_version_status" RENAME TO "enum__general_activities_v_version_status";
  EXCEPTION WHEN undefined_object THEN NULL; END $$;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DO $$ BEGIN
    ALTER TYPE "public"."enum__general_activities_v_version_status" RENAME TO "enum__activities_v_version_status";
  EXCEPTION WHEN undefined_object THEN NULL; END $$;

  ALTER INDEX IF EXISTS "payload_locked_documents_rels_general_activities_id_idx" RENAME TO "payload_locked_documents_rels_activities_id_idx";
  ALTER INDEX IF EXISTS "_reports_v_rels_general_activities_id_idx" RENAME TO "_reports_v_rels_activities_id_idx";
  ALTER INDEX IF EXISTS "reports_rels_general_activities_id_idx" RENAME TO "reports_rels_activities_id_idx";
  ALTER INDEX IF EXISTS "_issuances_v_rels_general_activities_id_idx" RENAME TO "_issuances_v_rels_activities_id_idx";
  ALTER INDEX IF EXISTS "issuances_rels_general_activities_id_idx" RENAME TO "issuances_rels_activities_id_idx";
  ALTER INDEX IF EXISTS "_general_activities_v_latest_idx" RENAME TO "_activities_v_latest_idx";
  ALTER INDEX IF EXISTS "_general_activities_v_updated_at_idx" RENAME TO "_activities_v_updated_at_idx";
  ALTER INDEX IF EXISTS "_general_activities_v_created_at_idx" RENAME TO "_activities_v_created_at_idx";
  ALTER INDEX IF EXISTS "_general_activities_v_version_version__status_idx" RENAME TO "_activities_v_version_version__status_idx";
  ALTER INDEX IF EXISTS "_general_activities_v_version_version_created_at_idx" RENAME TO "_activities_v_version_version_created_at_idx";
  ALTER INDEX IF EXISTS "_general_activities_v_version_version_updated_at_idx" RENAME TO "_activities_v_version_version_updated_at_idx";
  ALTER INDEX IF EXISTS "_general_activities_v_version_version_slug_idx" RENAME TO "_activities_v_version_version_slug_idx";
  ALTER INDEX IF EXISTS "_general_activities_v_version_version_academic_year_idx" RENAME TO "_activities_v_version_version_academic_year_idx";
  ALTER INDEX IF EXISTS "_general_activities_v_version_version_organization_idx" RENAME TO "_activities_v_version_version_organization_idx";
  ALTER INDEX IF EXISTS "_general_activities_v_parent_idx" RENAME TO "_activities_v_parent_idx";
  ALTER INDEX IF EXISTS "general_activities__status_idx" RENAME TO "activities__status_idx";
  ALTER INDEX IF EXISTS "general_activities_created_at_idx" RENAME TO "activities_created_at_idx";
  ALTER INDEX IF EXISTS "general_activities_updated_at_idx" RENAME TO "activities_updated_at_idx";
  ALTER INDEX IF EXISTS "general_activities_slug_idx" RENAME TO "activities_slug_idx";
  ALTER INDEX IF EXISTS "general_activities_academic_year_idx" RENAME TO "activities_academic_year_idx";
  ALTER INDEX IF EXISTS "general_activities_organization_idx" RENAME TO "activities_organization_idx";

  ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME CONSTRAINT "payload_locked_documents_rels_general_activities_fk" TO "payload_locked_documents_rels_activities_fk";
  ALTER TABLE IF EXISTS "_reports_v_rels" RENAME CONSTRAINT "_reports_v_rels_general_activities_fk" TO "_reports_v_rels_activities_fk";
  ALTER TABLE IF EXISTS "reports_rels" RENAME CONSTRAINT "reports_rels_general_activities_fk" TO "reports_rels_activities_fk";
  ALTER TABLE IF EXISTS "_issuances_v_rels" RENAME CONSTRAINT "_issuances_v_rels_general_activities_fk" TO "_issuances_v_rels_activities_fk";
  ALTER TABLE IF EXISTS "issuances_rels" RENAME CONSTRAINT "issuances_rels_general_activities_fk" TO "issuances_rels_activities_fk";

  ALTER TABLE IF EXISTS "payload_locked_documents_rels" RENAME COLUMN "general_activities_id" TO "activities_id";
  ALTER TABLE IF EXISTS "_reports_v_rels" RENAME COLUMN "general_activities_id" TO "activities_id";
  ALTER TABLE IF EXISTS "reports_rels" RENAME COLUMN "general_activities_id" TO "activities_id";
  ALTER TABLE IF EXISTS "_issuances_v_rels" RENAME COLUMN "general_activities_id" TO "activities_id";
  ALTER TABLE IF EXISTS "issuances_rels" RENAME COLUMN "general_activities_id" TO "activities_id";

  ALTER TABLE IF EXISTS "_general_activities_v_rels" RENAME CONSTRAINT "_general_activities_v_rels_parent_id_fk" TO "_activities_v_rels_parent_id_fk";
  ALTER TABLE IF EXISTS "general_activities_rels" RENAME CONSTRAINT "general_activities_rels_parent_id_fk" TO "activities_rels_parent_id_fk";
  ALTER TABLE IF EXISTS "_general_activities_v" RENAME CONSTRAINT "_general_activities_v_version_academic_year_id_academic_years_id_fk" TO "_activities_v_version_academic_year_id_academic_years_id_fk";
  ALTER TABLE IF EXISTS "_general_activities_v" RENAME CONSTRAINT "_general_activities_v_version_organization_id_organizations_id_fk" TO "_activities_v_version_organization_id_organizations_id_fk";
  ALTER TABLE IF EXISTS "_general_activities_v" RENAME CONSTRAINT "_general_activities_v_parent_id_general_activities_id_fk" TO "_activities_v_parent_id_activities_id_fk";
  ALTER TABLE IF EXISTS "general_activities" RENAME CONSTRAINT "general_activities_academic_year_id_academic_years_id_fk" TO "activities_academic_year_id_academic_years_id_fk";
  ALTER TABLE IF EXISTS "general_activities" RENAME CONSTRAINT "general_activities_organization_id_organizations_id_fk" TO "activities_organization_id_organizations_id_fk";

  ALTER TABLE IF EXISTS "_general_activities_v_rels" RENAME TO "_activities_v_rels";
  ALTER TABLE IF EXISTS "_general_activities_v" RENAME TO "_activities_v";
  ALTER TABLE IF EXISTS "general_activities_rels" RENAME TO "activities_rels";
  ALTER TABLE IF EXISTS "general_activities" RENAME TO "activities";`)
}
