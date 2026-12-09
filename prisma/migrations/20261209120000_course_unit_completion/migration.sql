-- AlterTable
ALTER TABLE "CourseCertificate" ADD COLUMN     "childProfileId" TEXT;

-- CreateTable
CREATE TABLE "CourseUnitCompletion" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "course" TEXT NOT NULL,
    "learner" TEXT NOT NULL DEFAULT '',
    "unit" INTEGER NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourseUnitCompletion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CourseUnitCompletion_userId_course_idx" ON "CourseUnitCompletion"("userId", "course");

-- CreateIndex
CREATE UNIQUE INDEX "CourseUnitCompletion_userId_course_learner_unit_key" ON "CourseUnitCompletion"("userId", "course", "learner", "unit");

-- AddForeignKey
ALTER TABLE "CourseUnitCompletion" ADD CONSTRAINT "CourseUnitCompletion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
