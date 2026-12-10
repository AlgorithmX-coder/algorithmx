-- AI Fluent: the AI tool the learner practises on (copilot, chatgpt, claude
-- or gemini), asked on the first visit to the course (owner, 2026-12-09).
-- Additive and nullable: existing enrolments keep working unchanged.
-- AlterTable
ALTER TABLE "Enrolment" ADD COLUMN     "tool" TEXT;
