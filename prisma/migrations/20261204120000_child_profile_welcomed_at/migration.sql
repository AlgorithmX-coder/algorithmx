-- A school pupil now answers the Cyber Heroes welcome questions (name and
-- favourite colour) the first time they sign in, like a family child does.
-- This records when they did, so they are asked once. Optional; no
-- existing row changes.
ALTER TABLE "ChildProfile" ADD COLUMN "welcomedAt" TIMESTAMP(3);
