-- CreateTable
CREATE TABLE "FluentNote" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "enrolmentId" TEXT NOT NULL,
    "module" INTEGER,
    "title" TEXT,
    "body" TEXT NOT NULL,
    "source" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FluentNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FluentNote_userId_idx" ON "FluentNote"("userId");

-- CreateIndex
CREATE INDEX "FluentNote_enrolmentId_idx" ON "FluentNote"("enrolmentId");

-- AddForeignKey
ALTER TABLE "FluentNote" ADD CONSTRAINT "FluentNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FluentNote" ADD CONSTRAINT "FluentNote_enrolmentId_fkey" FOREIGN KEY ("enrolmentId") REFERENCES "Enrolment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

