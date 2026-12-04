import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "people_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar
  );
  
  CREATE TABLE "_people_v_version_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"url" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "people_terms" ADD COLUMN "position" varchar;
  ALTER TABLE "people" ADD COLUMN "corporate_email" varchar;
  ALTER TABLE "people" ADD COLUMN "profile_picture_id" integer;
  ALTER TABLE "_people_v_version_terms" ADD COLUMN "position" varchar;
  ALTER TABLE "_people_v" ADD COLUMN "version_corporate_email" varchar;
  ALTER TABLE "_people_v" ADD COLUMN "version_profile_picture_id" integer;
  ALTER TABLE "people_social_links" ADD CONSTRAINT "people_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_people_v_version_social_links" ADD CONSTRAINT "_people_v_version_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_people_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "people_social_links_order_idx" ON "people_social_links" USING btree ("_order");
  CREATE INDEX "people_social_links_parent_id_idx" ON "people_social_links" USING btree ("_parent_id");
  CREATE INDEX "_people_v_version_social_links_order_idx" ON "_people_v_version_social_links" USING btree ("_order");
  CREATE INDEX "_people_v_version_social_links_parent_id_idx" ON "_people_v_version_social_links" USING btree ("_parent_id");
  ALTER TABLE "people" ADD CONSTRAINT "people_profile_picture_id_media_id_fk" FOREIGN KEY ("profile_picture_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_people_v" ADD CONSTRAINT "_people_v_version_profile_picture_id_media_id_fk" FOREIGN KEY ("version_profile_picture_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "people_profile_picture_idx" ON "people" USING btree ("profile_picture_id");
  CREATE INDEX "_people_v_version_version_profile_picture_idx" ON "_people_v" USING btree ("version_profile_picture_id");
   ALTER TABLE "people_social_links" ENABLE ROW LEVEL SECURITY;
   ALTER TABLE "_people_v_version_social_links" ENABLE ROW LEVEL SECURITY;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "people_social_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_people_v_version_social_links" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "people_social_links" CASCADE;
  DROP TABLE "_people_v_version_social_links" CASCADE;
  ALTER TABLE "people" DROP CONSTRAINT "people_profile_picture_id_media_id_fk";
  
  ALTER TABLE "_people_v" DROP CONSTRAINT "_people_v_version_profile_picture_id_media_id_fk";
  
  DROP INDEX "people_profile_picture_idx";
  DROP INDEX "_people_v_version_version_profile_picture_idx";
  ALTER TABLE "people_terms" DROP COLUMN "position";
  ALTER TABLE "people" DROP COLUMN "corporate_email";
  ALTER TABLE "people" DROP COLUMN "profile_picture_id";
  ALTER TABLE "_people_v_version_terms" DROP COLUMN "position";
  ALTER TABLE "_people_v" DROP COLUMN "version_corporate_email";
  ALTER TABLE "_people_v" DROP COLUMN "version_profile_picture_id";`)
}
