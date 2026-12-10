-- CreateTable
CREATE TABLE "FirmAiRules" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "approved" TEXT NOT NULL DEFAULT '',
    "notAllowed" TEXT NOT NULL DEFAULT '',
    "askWho" TEXT NOT NULL DEFAULT '',
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FirmAiRules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FirmAiRules_orgId_key" ON "FirmAiRules"("orgId");

-- AddForeignKey
ALTER TABLE "FirmAiRules" ADD CONSTRAINT "FirmAiRules_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organisation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
