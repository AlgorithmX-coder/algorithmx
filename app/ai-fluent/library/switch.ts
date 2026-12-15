/* THE LIBRARY SWITCH. Which edition of AI Fluent a NEW enrolment gets.
 *
 * False: every new enrolment is edition 1, the nine-module course, as it
 * always was. True: a new AI Fluent enrolment is edition 2, the module
 * library with the picker. Flipping it never moves anyone already enrolled:
 * an enrolment keeps the edition it was made with.
 *
 * Client-safe: a plain constant, no imports. */
export const FLUENT_LIBRARY_FOR_NEW_ENROLMENTS: boolean = false;
