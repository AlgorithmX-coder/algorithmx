-- CreateEnum
CREATE TYPE "ProblemKind" AS ENUM ('NOT_WORKING', 'CANNOT_SEE_OR_HEAR', 'MISTAKE', 'STUCK', 'OTHER');

-- CreateEnum
CREATE TYPE "ProblemStatus" AS ENUM ('NEW', 'LOOKING', 'FIXED', 'NOT_A_PROBLEM');

-- CreateTable
CREATE TABLE "ProblemReport" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT,
    "childProfileId" TEXT,
    "course" TEXT NOT NULL,
    "place" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "kind" "ProblemKind" NOT NULL,
    "note" TEXT,
    "userAgent" TEXT,
    "viewportW" INTEGER,
    "viewportH" INTEGER,
    "pixelRatio" DOUBLE PRECISION,
    "language" TEXT,
    "online" BOOLEAN,
    "buildId" TEXT,
    "status" "ProblemStatus" NOT NULL DEFAULT 'NEW',
    "resolvedAt" TIMESTAMP(3),
    "staffNote" TEXT,
    "emailedAt" TIMESTAMP(3),

    CONSTRAINT "ProblemReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProblemReport_status_createdAt_idx" ON "ProblemReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ProblemReport_course_createdAt_idx" ON "ProblemReport"("course", "createdAt");

-- CreateIndex
CREATE INDEX "ProblemReport_userId_createdAt_idx" ON "ProblemReport"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "ProblemReport" ADD CONSTRAINT "ProblemReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProblemReport" ADD CONSTRAINT "ProblemReport_childProfileId_fkey" FOREIGN KEY ("childProfileId") REFERENCES "ChildProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

