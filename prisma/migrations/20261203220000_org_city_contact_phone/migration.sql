-- Staff now record a school's town or city and its contact's phone number
-- when they set it up. Both are optional; no existing row changes.
ALTER TABLE "Organisation" ADD COLUMN "city" TEXT;
ALTER TABLE "Organisation" ADD COLUMN "contactPhone" TEXT;
