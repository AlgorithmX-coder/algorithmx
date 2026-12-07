-- Stages of education on a school (owner, 2026-12-07).
--
-- Staff mark which stages a school teaches: Primary, Secondary, College and
-- university. One, two or all three. The stages decide which courses the
-- school may put a new class on:
--   PRIMARY    Cyber Heroes
--   SECONDARY  Cyber Explorers and Cyber Ops
--   COLLEGE    Cyber Ops and Cyber Pro
--
-- SAFE ON EXISTING DATA. Every existing row is backfilled with the stages
-- that open exactly the courses it could choose before, so nobody loses a
-- course they have today:
--   kind SCHOOL        -> PRIMARY, SECONDARY (Heroes, Explorers, Ops)
--   kind ORGANISATION  -> PRIMARY, SECONDARY, COLLEGE (all four, Pro included)
-- No class, pupil or place is touched.

-- CreateEnum
CREATE TYPE "SchoolStage" AS ENUM ('PRIMARY', 'SECONDARY', 'COLLEGE');

-- AlterTable
ALTER TABLE "SchoolProfile" ADD COLUMN     "stages" "SchoolStage"[] DEFAULT ARRAY[]::"SchoolStage"[];

-- Backfill
UPDATE "SchoolProfile"
SET "stages" = ARRAY['PRIMARY', 'SECONDARY']::"SchoolStage"[]
WHERE "kind" = 'SCHOOL';

UPDATE "SchoolProfile"
SET "stages" = ARRAY['PRIMARY', 'SECONDARY', 'COLLEGE']::"SchoolStage"[]
WHERE "kind" = 'ORGANISATION';
