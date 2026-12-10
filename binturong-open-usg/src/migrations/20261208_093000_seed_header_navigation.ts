import { MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DO $$
   DECLARE header_id integer;
   BEGIN
     LOCK TABLE "header", "header_nav_items" IN SHARE ROW EXCLUSIVE MODE;
     IF NOT EXISTS (SELECT 1 FROM "header_nav_items") THEN
       SELECT "id" INTO header_id FROM "header" ORDER BY "id" LIMIT 1;
       IF header_id IS NULL THEN
         INSERT INTO "header" DEFAULT VALUES RETURNING "id" INTO header_id;
       END IF;
       INSERT INTO "header_nav_items" ("_order", "_parent_id", "id", "link_type", "link_new_tab", "link_url", "link_label", "section")
       SELECT v."_order", header_id, v."id", 'custom'::"enum_header_nav_items_link_type", false, v."url", v."label", v."section"::"enum_header_nav_items_section"
       FROM (VALUES
         (1, 'seed-home', '/', 'Home', 'home'),
         (2, 'seed-updates', '/posts', 'Latest Updates', 'updates'),
         (3, 'seed-services', '/services', 'Student Services', 'services'),
         (4, 'seed-government', '/government', 'Government', 'government'),
         (5, 'seed-transparency', '/transparency', 'Transparency', 'transparency'),
         (6, 'seed-archives', '/archives', 'Archives', 'archives'),
         (7, 'seed-contact', '/contact', 'Contact', 'contact')
       ) AS v("_order", "id", "url", "label", "section")
       WHERE v."section" NOT IN ('services', 'contact')
          OR EXISTS (SELECT 1 FROM "student_services" WHERE "slug" = v."section" AND "_status" = 'published');
     END IF;
   END $$;`)
}

export async function down(): Promise<void> {
  // Seed defaults become editable content. Keep them on rollback.
}
