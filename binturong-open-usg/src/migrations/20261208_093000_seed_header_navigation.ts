import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DO $$
   BEGIN
     IF NOT EXISTS (SELECT 1 FROM "header_nav_items" WHERE "_parent_id" = 1) THEN
       INSERT INTO "header" ("id") VALUES (1) ON CONFLICT ("id") DO NOTHING;
       PERFORM setval('header_id_seq', GREATEST((SELECT last_value FROM header_id_seq), 1));
       INSERT INTO "header_nav_items" ("_order", "_parent_id", "id", "link_type", "link_new_tab", "link_url", "link_label", "section")
       SELECT v."_order", 1, v."id", 'custom'::"enum_header_nav_items_link_type", false, v."url", v."label", v."section"::"enum_header_nav_items_section"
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
          OR EXISTS (SELECT 1 FROM "pages" WHERE "slug" = v."section");
     END IF;
   END $$;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "header_nav_items" WHERE "id" LIKE 'seed-%';`)
}
