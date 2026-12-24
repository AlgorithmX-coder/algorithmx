-- Data only: no table or column changes.
--
-- AI Fluent (owner, 2026-12-24): course updates reach every learner on the
-- account they already have. Every AI Fluent enrolment still on edition 1
-- (the nine-module course) that is not finished and has no certificate moves
-- to edition 2 (the module library). On their next visit the course home
-- sends them to the picker (app/ai-fluent/start), as for any new learner.
--
-- Stays on edition 1: a finished enrolment (completedAt set) or one with a
-- certificate, so the certificate's wording (certCopyFor) stays true.
--
-- Kept: every ModuleProgress, SandboxAttempt, PlaybookEntry and FluentNote
-- row. The nine are modules 1 to 9 and the library is 101 and up, so the old
-- rows never count toward edition 2 progress or its completion.
UPDATE "Enrolment" AS e
SET "edition" = 2,
    "picks" = COALESCE(e."picks", ARRAY[]::INTEGER[])
FROM "Product" AS p
WHERE p."id" = e."productId"
  AND p."slug" = 'ai-fluent'
  AND e."edition" = 1
  AND e."completedAt" IS NULL
  AND NOT EXISTS (SELECT 1 FROM "Certificate" AS c WHERE c."enrolmentId" = e."id");
