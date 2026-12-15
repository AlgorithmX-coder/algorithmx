-- AlterTable
ALTER TABLE "Enrolment" ADD COLUMN     "edition" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "jobTitle" TEXT,
ADD COLUMN     "onFeet" BOOLEAN,
ADD COLUMN     "picks" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "toolPlan" TEXT;

