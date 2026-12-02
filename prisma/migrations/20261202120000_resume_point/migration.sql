-- CreateTable
CREATE TABLE "ResumePoint" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "course" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "state" JSONB NOT NULL,
    "label" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResumePoint_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ResumePoint_userId_course_unit_key" ON "ResumePoint"("userId", "course", "unit");

-- CreateIndex
CREATE INDEX "ResumePoint_userId_idx" ON "ResumePoint"("userId");

-- AddForeignKey
ALTER TABLE "ResumePoint" ADD CONSTRAINT "ResumePoint_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
