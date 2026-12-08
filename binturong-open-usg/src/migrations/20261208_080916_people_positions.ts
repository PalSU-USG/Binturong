import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "people_terms" ADD COLUMN "position_other" varchar;
  ALTER TABLE "_people_v_version_terms" ADD COLUMN "position_other" varchar;
  UPDATE "people_terms" SET "position_other" = "position"
  WHERE "position" IS NOT NULL AND lower(btrim("position")) NOT IN (lower('President'), lower('Executive Secretary'), lower('Assistant Executive Secretary'), lower('Press Relations Officer'), lower('Secretary for Student Activities and Development'), lower('Undersecretary for Student Activities and Development'), lower('Secretary for Budget, Finance, and Management'), lower('Assistant Secretary for Budget, Finance, and Management'), lower('Procurement Officer'), lower('Property Custodian'), lower('Assistant Property Custodian'), lower('Secretary for Internal Auditing'), lower('Assistant Secretary for Internal Auditing'), lower('Secretary for Evaluation'), lower('Undersecretary for Program Evaluation'), lower('Undersecretary for Service Evaluation'), lower('Assistant Secretary for Evaluation'), lower('Secretary for External Affairs'), lower('Undersecretary for Communications and Sponsorships'), lower('Undersecretary for Linkages and Partnerships'), lower('Assistant Secretary for External Affairs'), lower('Media and Creatives Director'), lower('Media and Creatives Associate Director'), lower('Internal Media and Creatives Officer'), lower('External Media and Creatives Officer'), lower('Secretary for Income Generating Projects and Marketing'), lower('Undersecretary for Income Generating Projects'), lower('Undersecretary for Marketing'), lower('Assistant Secretary for Income Generating Projects and Marketing'), lower('Secretary for Planning and Student Monitoring'), lower('Undersecretary for Planning'), lower('Undersecretary for Student Monitoring'), lower('Assistant Secretary for Planning and Student Monitoring'), lower('Website Manager'), lower('Assistant Website Manager'));
  UPDATE "_people_v_version_terms" SET "position_other" = "position"
  WHERE "position" IS NOT NULL AND lower(btrim("position")) NOT IN (lower('President'), lower('Executive Secretary'), lower('Assistant Executive Secretary'), lower('Press Relations Officer'), lower('Secretary for Student Activities and Development'), lower('Undersecretary for Student Activities and Development'), lower('Secretary for Budget, Finance, and Management'), lower('Assistant Secretary for Budget, Finance, and Management'), lower('Procurement Officer'), lower('Property Custodian'), lower('Assistant Property Custodian'), lower('Secretary for Internal Auditing'), lower('Assistant Secretary for Internal Auditing'), lower('Secretary for Evaluation'), lower('Undersecretary for Program Evaluation'), lower('Undersecretary for Service Evaluation'), lower('Assistant Secretary for Evaluation'), lower('Secretary for External Affairs'), lower('Undersecretary for Communications and Sponsorships'), lower('Undersecretary for Linkages and Partnerships'), lower('Assistant Secretary for External Affairs'), lower('Media and Creatives Director'), lower('Media and Creatives Associate Director'), lower('Internal Media and Creatives Officer'), lower('External Media and Creatives Officer'), lower('Secretary for Income Generating Projects and Marketing'), lower('Undersecretary for Income Generating Projects'), lower('Undersecretary for Marketing'), lower('Assistant Secretary for Income Generating Projects and Marketing'), lower('Secretary for Planning and Student Monitoring'), lower('Undersecretary for Planning'), lower('Undersecretary for Student Monitoring'), lower('Assistant Secretary for Planning and Student Monitoring'), lower('Website Manager'), lower('Assistant Website Manager'));
  UPDATE "people_terms" SET "position" = CASE
    WHEN lower(btrim("position")) = lower('President') THEN 'p01'
    WHEN lower(btrim("position")) = lower('Executive Secretary') THEN 'p02'
    WHEN lower(btrim("position")) = lower('Assistant Executive Secretary') THEN 'p03'
    WHEN lower(btrim("position")) = lower('Press Relations Officer') THEN 'p04'
    WHEN lower(btrim("position")) = lower('Secretary for Student Activities and Development') THEN 'p05'
    WHEN lower(btrim("position")) = lower('Undersecretary for Student Activities and Development') THEN 'p06'
    WHEN lower(btrim("position")) = lower('Secretary for Budget, Finance, and Management') THEN 'p07'
    WHEN lower(btrim("position")) = lower('Assistant Secretary for Budget, Finance, and Management') THEN 'p08'
    WHEN lower(btrim("position")) = lower('Procurement Officer') THEN 'p09'
    WHEN lower(btrim("position")) = lower('Property Custodian') THEN 'p10'
    WHEN lower(btrim("position")) = lower('Assistant Property Custodian') THEN 'p11'
    WHEN lower(btrim("position")) = lower('Secretary for Internal Auditing') THEN 'p12'
    WHEN lower(btrim("position")) = lower('Assistant Secretary for Internal Auditing') THEN 'p13'
    WHEN lower(btrim("position")) = lower('Secretary for Evaluation') THEN 'p14'
    WHEN lower(btrim("position")) = lower('Undersecretary for Program Evaluation') THEN 'p15'
    WHEN lower(btrim("position")) = lower('Undersecretary for Service Evaluation') THEN 'p16'
    WHEN lower(btrim("position")) = lower('Assistant Secretary for Evaluation') THEN 'p17'
    WHEN lower(btrim("position")) = lower('Secretary for External Affairs') THEN 'p18'
    WHEN lower(btrim("position")) = lower('Undersecretary for Communications and Sponsorships') THEN 'p19'
    WHEN lower(btrim("position")) = lower('Undersecretary for Linkages and Partnerships') THEN 'p20'
    WHEN lower(btrim("position")) = lower('Assistant Secretary for External Affairs') THEN 'p21'
    WHEN lower(btrim("position")) = lower('Media and Creatives Director') THEN 'p22'
    WHEN lower(btrim("position")) = lower('Media and Creatives Associate Director') THEN 'p23'
    WHEN lower(btrim("position")) = lower('Internal Media and Creatives Officer') THEN 'p24'
    WHEN lower(btrim("position")) = lower('External Media and Creatives Officer') THEN 'p25'
    WHEN lower(btrim("position")) = lower('Secretary for Income Generating Projects and Marketing') THEN 'p26'
    WHEN lower(btrim("position")) = lower('Undersecretary for Income Generating Projects') THEN 'p27'
    WHEN lower(btrim("position")) = lower('Undersecretary for Marketing') THEN 'p28'
    WHEN lower(btrim("position")) = lower('Assistant Secretary for Income Generating Projects and Marketing') THEN 'p29'
    WHEN lower(btrim("position")) = lower('Secretary for Planning and Student Monitoring') THEN 'p30'
    WHEN lower(btrim("position")) = lower('Undersecretary for Planning') THEN 'p31'
    WHEN lower(btrim("position")) = lower('Undersecretary for Student Monitoring') THEN 'p32'
    WHEN lower(btrim("position")) = lower('Assistant Secretary for Planning and Student Monitoring') THEN 'p33'
    WHEN lower(btrim("position")) = lower('Website Manager') THEN 'p34'
    WHEN lower(btrim("position")) = lower('Assistant Website Manager') THEN 'p35'
    ELSE 'other'
  END
  WHERE "position" IS NOT NULL;
  UPDATE "_people_v_version_terms" SET "position" = CASE
    WHEN lower(btrim("position")) = lower('President') THEN 'p01'
    WHEN lower(btrim("position")) = lower('Executive Secretary') THEN 'p02'
    WHEN lower(btrim("position")) = lower('Assistant Executive Secretary') THEN 'p03'
    WHEN lower(btrim("position")) = lower('Press Relations Officer') THEN 'p04'
    WHEN lower(btrim("position")) = lower('Secretary for Student Activities and Development') THEN 'p05'
    WHEN lower(btrim("position")) = lower('Undersecretary for Student Activities and Development') THEN 'p06'
    WHEN lower(btrim("position")) = lower('Secretary for Budget, Finance, and Management') THEN 'p07'
    WHEN lower(btrim("position")) = lower('Assistant Secretary for Budget, Finance, and Management') THEN 'p08'
    WHEN lower(btrim("position")) = lower('Procurement Officer') THEN 'p09'
    WHEN lower(btrim("position")) = lower('Property Custodian') THEN 'p10'
    WHEN lower(btrim("position")) = lower('Assistant Property Custodian') THEN 'p11'
    WHEN lower(btrim("position")) = lower('Secretary for Internal Auditing') THEN 'p12'
    WHEN lower(btrim("position")) = lower('Assistant Secretary for Internal Auditing') THEN 'p13'
    WHEN lower(btrim("position")) = lower('Secretary for Evaluation') THEN 'p14'
    WHEN lower(btrim("position")) = lower('Undersecretary for Program Evaluation') THEN 'p15'
    WHEN lower(btrim("position")) = lower('Undersecretary for Service Evaluation') THEN 'p16'
    WHEN lower(btrim("position")) = lower('Assistant Secretary for Evaluation') THEN 'p17'
    WHEN lower(btrim("position")) = lower('Secretary for External Affairs') THEN 'p18'
    WHEN lower(btrim("position")) = lower('Undersecretary for Communications and Sponsorships') THEN 'p19'
    WHEN lower(btrim("position")) = lower('Undersecretary for Linkages and Partnerships') THEN 'p20'
    WHEN lower(btrim("position")) = lower('Assistant Secretary for External Affairs') THEN 'p21'
    WHEN lower(btrim("position")) = lower('Media and Creatives Director') THEN 'p22'
    WHEN lower(btrim("position")) = lower('Media and Creatives Associate Director') THEN 'p23'
    WHEN lower(btrim("position")) = lower('Internal Media and Creatives Officer') THEN 'p24'
    WHEN lower(btrim("position")) = lower('External Media and Creatives Officer') THEN 'p25'
    WHEN lower(btrim("position")) = lower('Secretary for Income Generating Projects and Marketing') THEN 'p26'
    WHEN lower(btrim("position")) = lower('Undersecretary for Income Generating Projects') THEN 'p27'
    WHEN lower(btrim("position")) = lower('Undersecretary for Marketing') THEN 'p28'
    WHEN lower(btrim("position")) = lower('Assistant Secretary for Income Generating Projects and Marketing') THEN 'p29'
    WHEN lower(btrim("position")) = lower('Secretary for Planning and Student Monitoring') THEN 'p30'
    WHEN lower(btrim("position")) = lower('Undersecretary for Planning') THEN 'p31'
    WHEN lower(btrim("position")) = lower('Undersecretary for Student Monitoring') THEN 'p32'
    WHEN lower(btrim("position")) = lower('Assistant Secretary for Planning and Student Monitoring') THEN 'p33'
    WHEN lower(btrim("position")) = lower('Website Manager') THEN 'p34'
    WHEN lower(btrim("position")) = lower('Assistant Website Manager') THEN 'p35'
    ELSE 'other'
  END
  WHERE "position" IS NOT NULL;
  CREATE TYPE "public"."enum_people_terms_position" AS ENUM('p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p07', 'p08', 'p09', 'p10', 'p11', 'p12', 'p13', 'p14', 'p15', 'p16', 'p17', 'p18', 'p19', 'p20', 'p21', 'p22', 'p23', 'p24', 'p25', 'p26', 'p27', 'p28', 'p29', 'p30', 'p31', 'p32', 'p33', 'p34', 'p35', 'other');
  CREATE TYPE "public"."enum__people_v_version_terms_position" AS ENUM('p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p07', 'p08', 'p09', 'p10', 'p11', 'p12', 'p13', 'p14', 'p15', 'p16', 'p17', 'p18', 'p19', 'p20', 'p21', 'p22', 'p23', 'p24', 'p25', 'p26', 'p27', 'p28', 'p29', 'p30', 'p31', 'p32', 'p33', 'p34', 'p35', 'other');
  ALTER TABLE "people_terms" ALTER COLUMN "position" SET DATA TYPE "public"."enum_people_terms_position" USING "position"::"public"."enum_people_terms_position";
  ALTER TABLE "_people_v_version_terms" ALTER COLUMN "position" SET DATA TYPE "public"."enum__people_v_version_terms_position" USING "position"::"public"."enum__people_v_version_terms_position";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "people_terms" ALTER COLUMN "position" SET DATA TYPE varchar
    USING "position"::text;
  ALTER TABLE "_people_v_version_terms" ALTER COLUMN "position" SET DATA TYPE varchar
    USING "position"::text;

  WITH labels(code, title) AS (VALUES
    ('p01', 'President'),
    ('p02', 'Executive Secretary'),
    ('p03', 'Assistant Executive Secretary'),
    ('p04', 'Press Relations Officer'),
    ('p05', 'Secretary for Student Activities and Development'),
    ('p06', 'Undersecretary for Student Activities and Development'),
    ('p07', 'Secretary for Budget, Finance, and Management'),
    ('p08', 'Assistant Secretary for Budget, Finance, and Management'),
    ('p09', 'Procurement Officer'),
    ('p10', 'Property Custodian'),
    ('p11', 'Assistant Property Custodian'),
    ('p12', 'Secretary for Internal Auditing'),
    ('p13', 'Assistant Secretary for Internal Auditing'),
    ('p14', 'Secretary for Evaluation'),
    ('p15', 'Undersecretary for Program Evaluation'),
    ('p16', 'Undersecretary for Service Evaluation'),
    ('p17', 'Assistant Secretary for Evaluation'),
    ('p18', 'Secretary for External Affairs'),
    ('p19', 'Undersecretary for Communications and Sponsorships'),
    ('p20', 'Undersecretary for Linkages and Partnerships'),
    ('p21', 'Assistant Secretary for External Affairs'),
    ('p22', 'Media and Creatives Director'),
    ('p23', 'Media and Creatives Associate Director'),
    ('p24', 'Internal Media and Creatives Officer'),
    ('p25', 'External Media and Creatives Officer'),
    ('p26', 'Secretary for Income Generating Projects and Marketing'),
    ('p27', 'Undersecretary for Income Generating Projects'),
    ('p28', 'Undersecretary for Marketing'),
    ('p29', 'Assistant Secretary for Income Generating Projects and Marketing'),
    ('p30', 'Secretary for Planning and Student Monitoring'),
    ('p31', 'Undersecretary for Planning'),
    ('p32', 'Undersecretary for Student Monitoring'),
    ('p33', 'Assistant Secretary for Planning and Student Monitoring'),
    ('p34', 'Website Manager'),
    ('p35', 'Assistant Website Manager')
  ), restored_terms AS (
    UPDATE "people_terms" AS term
    SET "position" = CASE WHEN term."position" = 'other' THEN term."position_other"
      ELSE (SELECT title FROM labels WHERE code = term."position") END
    WHERE term."position" IS NOT NULL
  )
  UPDATE "_people_v_version_terms" AS term
  SET "position" = CASE WHEN term."position" = 'other' THEN term."position_other"
    ELSE (SELECT title FROM labels WHERE code = term."position") END
  WHERE term."position" IS NOT NULL;

  ALTER TABLE "people_terms" DROP COLUMN "position_other";
  ALTER TABLE "_people_v_version_terms" DROP COLUMN "position_other";
  DROP TYPE "public"."enum_people_terms_position";
  DROP TYPE "public"."enum__people_v_version_terms_position";`)
}
