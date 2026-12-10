-- AlterTable
ALTER TABLE "CourseUnitCompletion" ADD COLUMN     "detail" JSONB,
ADD COLUMN     "xp" INTEGER NOT NULL DEFAULT 0;

