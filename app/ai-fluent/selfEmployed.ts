/* Which account to use when the learner works for themselves. The usual
 * rule ("the account your company gave you") does not fit someone who is
 * the company. This is the working wording (BUILD-SPEC section 10) and is
 * not yet confirmed by the owner: keep it here, in one place, so it can
 * change once. Used wherever the learner is their own boss (326, 327, 352). */
export const SELF_EMPLOYED_ACCOUNT = {
  title: "Which account",
  tag: "If you work for yourself",
  body: "If you work for yourself, use a business account for customer details. On a personal account, leave out anything that identifies a customer.",
} as const;

/* The rules panel's lines for a module flagged selfEmployed: the same
 * wording, one sentence a line, and the one rule that never changes. */
export const SELF_EMPLOYED_RULE_LINES: readonly string[] = [...SELF_EMPLOYED_ACCOUNT.body.split(/(?<=\.)\s+/), "Passwords never."];
