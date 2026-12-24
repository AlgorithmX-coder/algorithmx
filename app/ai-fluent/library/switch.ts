/* THE LIBRARY SWITCH. Which edition of AI Fluent a NEW enrolment gets.
 *
 * False: every new enrolment is edition 1, the nine-module course, as it
 * always was. True: a new AI Fluent enrolment is edition 2, the module
 * library with the picker. Flipping it never moves anyone already enrolled:
 * an enrolment keeps the edition it was made with.
 *
 * Once, on 2026-12-24 (owner: course updates reach every existing account,
 * nobody makes a new one), two data migrations moved every edition 1
 * enrolment to the library:
 *  - unfinished, with no certificate, to edition 2
 *    (prisma/migrations/20261224120000_fluent_move_unfinished_to_library);
 *  - finished or certified, to edition 3: the library, with the earlier
 *    course's certificate, completion date and score kept as they were
 *    (prisma/migrations/20261224170000_fluent_move_finished_to_library).
 * No edition 1 enrolments remain. A new enrolment is always edition 2;
 * nothing writes 3 but that migration (editions.ts).
 *
 * Client-safe: a plain constant, no imports. */
export const FLUENT_LIBRARY_FOR_NEW_ENROLMENTS: boolean = true;
