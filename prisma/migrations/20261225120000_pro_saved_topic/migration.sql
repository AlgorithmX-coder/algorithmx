-- CreateTable
CREATE TABLE "ProSavedTopic" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProSavedTopic_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProSavedTopic_userId_topicId_key" ON "ProSavedTopic"("userId", "topicId");

-- AddForeignKey
ALTER TABLE "ProSavedTopic" ADD CONSTRAINT "ProSavedTopic_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

