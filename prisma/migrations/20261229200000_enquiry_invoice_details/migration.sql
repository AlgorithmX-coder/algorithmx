-- Keep what the invoice PDF shows, so /admin can draw it again.
ALTER TABLE "EnquiryInvoice" ADD COLUMN "memo" TEXT;
ALTER TABLE "EnquiryInvoice" ADD COLUMN "poNumber" TEXT;
ALTER TABLE "EnquiryInvoice" ADD COLUMN "billAddress" TEXT[] DEFAULT ARRAY[]::TEXT[];
