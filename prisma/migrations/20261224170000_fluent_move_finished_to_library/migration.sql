-- Data only: no table or column changes.
--
-- AI Fluent (owner, 2026-12-24): course updates reach every learner on the
-- account they already have. The earlier migration
-- (20261224120000_fluent_move_unfinished_to_library) moved every unfinished,
-- uncertified edition 1 enrolment to edition 2. So every AI Fluent enrolment
-- still on edition 1 is finished or certified. This moves all of them to
-- edition 3: the module library, with a certificate from the earlier
-- (nine-module) course. Edition 3 is the library in every way (editionOf),
-- except that its certificate keeps the nine modules' words
-- (certificateEditionOf). On their next visit the course home sends them
-- to the picker (app/ai-fluent/start), as for any new learner.
--
-- Not touched: completedAt, finalScore, every Certificate row, and every
-- ModuleProgress, SandboxAttempt, PlaybookEntry and FluentNote row. The
-- earlier result and certificate stay exactly as they were. The nine are
-- modules 1 to 9 and the library is 101 and up, so the old rows never count
-- toward library progress or its completion.
UPDATE "Enrolment" AS e
SET "edition" = 3,
    "picks" = COALESCE(e."picks", ARRAY[]::INTEGER[])
FROM "Product" AS p
WHERE p."id" = e."productId"
  AND p."slug" = 'ai-fluent'
  AND e."edition" = 1;
