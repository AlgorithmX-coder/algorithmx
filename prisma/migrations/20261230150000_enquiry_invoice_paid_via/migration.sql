-- How an enquiry invoice was paid: "stripe", or what staff ticked
-- ("bank transfer", "cash", "cheque"). Nullable, no backfill.
ALTER TABLE "EnquiryInvoice" ADD COLUMN "paidVia" TEXT;
