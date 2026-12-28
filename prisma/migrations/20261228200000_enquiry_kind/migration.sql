-- Company enquiries join the school ones in a single Enquiries list.
-- Additive only: every existing row is a school enquiry.
ALTER TABLE "SchoolEnquiry" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'school';
ALTER TABLE "SchoolEnquiry" ALTER COLUMN "phase" DROP NOT NULL;
