/* THE LIBRARY SWITCH. Which edition of AI Fluent a NEW enrolment gets.
 *
 * False: every new enrolment is edition 1, the nine-module course, as it
 * always was. True: a new AI Fluent enrolment is edition 2, the module
 * library with the picker. Flipping it never moves anyone already enrolled:
 * an enrolment keeps the edition it was made with.
 *
 * Once, on 2026-12-24 (owner: course updates reach every existing account,
 * nobody makes a new one), a data migration moved every edition 1
 * enrolment that was unfinished and had no certificate to edition 2
 * (prisma/migrations/20261224120000_fluent_move_unfinished_to_library).
 * Only finished or certified enrolments are still on edition 1.
 *
 * Client-safe: a plain constant, no imports. */
export const FLUENT_LIBRARY_FOR_NEW_ENROLMENTS: boolean = true;
