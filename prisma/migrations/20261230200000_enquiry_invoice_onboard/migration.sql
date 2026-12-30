-- The company an enquiry invoice set up (Onboard in /admin/enquiries).
-- Nullable, no backfill.
ALTER TABLE "EnquiryInvoice" ADD COLUMN "orgId" TEXT;
ALTER TABLE "EnquiryInvoice" ADD COLUMN "onboardedAt" TIMESTAMP(3);
