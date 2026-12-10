import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Feature #9 Task3 correction: renaming `pages` -> `student-services` renames the
// main/version tables and `pages_rels`, but Payload also stores blocks and
// hero-links in prefixed child tables. Payload queries those children using the
// `student_services` / `_student_services_v` prefixes, so rename them too. The
// `pages_id` relationship key in `student_services_rels` / `_student_services_v_rels`
// must become `student_services_id`. Data is preserved; no applied migration is
// edited.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   -- Main-collection block and hero-link child tables.
   ALTER TABLE IF EXISTS "pages_blocks_archive" RENAME TO "student_services_blocks_archive";
   ALTER TABLE IF EXISTS "pages_blocks_content" RENAME TO "student_services_blocks_content";
   ALTER TABLE IF EXISTS "pages_blocks_content_columns" RENAME TO "student_services_blocks_content_columns";
   ALTER TABLE IF EXISTS "pages_blocks_cta" RENAME TO "student_services_blocks_cta";
   ALTER TABLE IF EXISTS "pages_blocks_cta_links" RENAME TO "student_services_blocks_cta_links";
   ALTER TABLE IF EXISTS "pages_blocks_form_block" RENAME TO "student_services_blocks_form_block";
   ALTER TABLE IF EXISTS "pages_blocks_media_block" RENAME TO "student_services_blocks_media_block";
   ALTER TABLE IF EXISTS "pages_hero_links" RENAME TO "student_services_hero_links";

   -- Versioned block and hero-link child tables.
   ALTER TABLE IF EXISTS "_pages_v_blocks_archive" RENAME TO "_student_services_v_blocks_archive";
   ALTER TABLE IF EXISTS "_pages_v_blocks_content" RENAME TO "_student_services_v_blocks_content";
   ALTER TABLE IF EXISTS "_pages_v_blocks_content_columns" RENAME TO "_student_services_v_blocks_content_columns";
   ALTER TABLE IF EXISTS "_pages_v_blocks_cta" RENAME TO "_student_services_v_blocks_cta";
   ALTER TABLE IF EXISTS "_pages_v_blocks_cta_links" RENAME TO "_student_services_v_blocks_cta_links";
   ALTER TABLE IF EXISTS "_pages_v_blocks_form_block" RENAME TO "_student_services_v_blocks_form_block";
   ALTER TABLE IF EXISTS "_pages_v_blocks_media_block" RENAME TO "_student_services_v_blocks_media_block";
   ALTER TABLE IF EXISTS "_pages_v_version_hero_links" RENAME TO "_student_services_v_version_hero_links";

   -- Relationship key rename left by 20261202_200000_rename_pages_to_student_services.
   ALTER TABLE IF EXISTS "student_services_rels" RENAME COLUMN "pages_id" TO "student_services_id";
   ALTER TABLE IF EXISTS "_student_services_v_rels" RENAME COLUMN "pages_id" TO "student_services_id";
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE IF EXISTS "student_services_rels" RENAME COLUMN "student_services_id" TO "pages_id";
   ALTER TABLE IF EXISTS "_student_services_v_rels" RENAME COLUMN "student_services_id" TO "pages_id";

   ALTER TABLE IF EXISTS "_student_services_v_version_hero_links" RENAME TO "_pages_v_version_hero_links";
   ALTER TABLE IF EXISTS "_student_services_v_blocks_media_block" RENAME TO "_pages_v_blocks_media_block";
   ALTER TABLE IF EXISTS "_student_services_v_blocks_form_block" RENAME TO "_pages_v_blocks_form_block";
   ALTER TABLE IF EXISTS "_student_services_v_blocks_cta_links" RENAME TO "_pages_v_blocks_cta_links";
   ALTER TABLE IF EXISTS "_student_services_v_blocks_cta" RENAME TO "_pages_v_blocks_cta";
   ALTER TABLE IF EXISTS "_student_services_v_blocks_content_columns" RENAME TO "_pages_v_blocks_content_columns";
   ALTER TABLE IF EXISTS "_student_services_v_blocks_content" RENAME TO "_pages_v_blocks_content";
   ALTER TABLE IF EXISTS "_student_services_v_blocks_archive" RENAME TO "_pages_v_blocks_archive";

   ALTER TABLE IF EXISTS "student_services_hero_links" RENAME TO "pages_hero_links";
   ALTER TABLE IF EXISTS "student_services_blocks_media_block" RENAME TO "pages_blocks_media_block";
   ALTER TABLE IF EXISTS "student_services_blocks_form_block" RENAME TO "pages_blocks_form_block";
   ALTER TABLE IF EXISTS "student_services_blocks_cta_links" RENAME TO "pages_blocks_cta_links";
   ALTER TABLE IF EXISTS "student_services_blocks_cta" RENAME TO "pages_blocks_cta";
   ALTER TABLE IF EXISTS "student_services_blocks_content_columns" RENAME TO "pages_blocks_content_columns";
   ALTER TABLE IF EXISTS "student_services_blocks_content" RENAME TO "pages_blocks_content";
   ALTER TABLE IF EXISTS "student_services_blocks_archive" RENAME TO "pages_blocks_archive";
  `)
}
