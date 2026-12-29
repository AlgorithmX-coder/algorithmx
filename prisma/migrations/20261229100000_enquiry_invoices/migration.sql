-- CreateTable
CREATE TABLE "EnquiryInvoice" (
    "id" TEXT NOT NULL,
    "enquiryId" TEXT NOT NULL,
    "stripeInvoiceId" TEXT NOT NULL,
    "number" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "totalPence" INTEGER NOT NULL,
    "units" INTEGER NOT NULL,
    "lines" JSONB NOT NULL,
    "billTo" TEXT NOT NULL,
    "sentTo" TEXT NOT NULL,
    "hostedUrl" TEXT,
    "pdfUrl" TEXT,
    "dueAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "staffId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EnquiryInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EnquiryInvoice_stripeInvoiceId_key" ON "EnquiryInvoice"("stripeInvoiceId");

-- CreateIndex
CREATE INDEX "EnquiryInvoice_enquiryId_createdAt_idx" ON "EnquiryInvoice"("enquiryId", "createdAt");

-- AddForeignKey
ALTER TABLE "EnquiryInvoice" ADD CONSTRAINT "EnquiryInvoice_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "SchoolEnquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
