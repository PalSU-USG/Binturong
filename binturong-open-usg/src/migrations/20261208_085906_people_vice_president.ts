import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_people_terms_position" ADD VALUE 'p36' BEFORE 'p02';
  ALTER TYPE "public"."enum__people_v_version_terms_position" ADD VALUE 'p36' BEFORE 'p02';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "people_terms" ALTER COLUMN "position" SET DATA TYPE text
    USING "position"::text;
  UPDATE "people_terms"
  SET "position" = 'other', "position_other" = 'Vice President'
  WHERE "position" = 'p36';
  DROP TYPE "public"."enum_people_terms_position";
  CREATE TYPE "public"."enum_people_terms_position" AS ENUM('p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p07', 'p08', 'p09', 'p10', 'p11', 'p12', 'p13', 'p14', 'p15', 'p16', 'p17', 'p18', 'p19', 'p20', 'p21', 'p22', 'p23', 'p24', 'p25', 'p26', 'p27', 'p28', 'p29', 'p30', 'p31', 'p32', 'p33', 'p34', 'p35', 'other');
  ALTER TABLE "people_terms" ALTER COLUMN "position" SET DATA TYPE "public"."enum_people_terms_position" USING "position"::"public"."enum_people_terms_position";
  ALTER TABLE "_people_v_version_terms" ALTER COLUMN "position" SET DATA TYPE text
    USING "position"::text;
  UPDATE "_people_v_version_terms"
  SET "position" = 'other', "position_other" = 'Vice President'
  WHERE "position" = 'p36';
  DROP TYPE "public"."enum__people_v_version_terms_position";
  CREATE TYPE "public"."enum__people_v_version_terms_position" AS ENUM('p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p07', 'p08', 'p09', 'p10', 'p11', 'p12', 'p13', 'p14', 'p15', 'p16', 'p17', 'p18', 'p19', 'p20', 'p21', 'p22', 'p23', 'p24', 'p25', 'p26', 'p27', 'p28', 'p29', 'p30', 'p31', 'p32', 'p33', 'p34', 'p35', 'other');
  ALTER TABLE "_people_v_version_terms" ALTER COLUMN "position" SET DATA TYPE "public"."enum__people_v_version_terms_position" USING "position"::"public"."enum__people_v_version_terms_position";`)
}
