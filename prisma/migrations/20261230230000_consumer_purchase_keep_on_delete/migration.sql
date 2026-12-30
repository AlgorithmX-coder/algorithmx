-- Keep the payment record when an account is deleted (owner, 2026-12-30).
-- Additive: the column may now be empty; no existing row changes.

-- DropForeignKey
ALTER TABLE "ConsumerPurchase" DROP CONSTRAINT "ConsumerPurchase_userId_fkey";

-- AlterTable
ALTER TABLE "ConsumerPurchase" ALTER COLUMN "userId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "ConsumerPurchase" ADD CONSTRAINT "ConsumerPurchase_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

