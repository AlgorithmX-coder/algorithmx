import type { Account, DataClass, Verdict } from "./types";

/* Client-safe grading text shared by the browser (instant rules verdict)
 * and the grade route (the fallback when the model is unavailable). Every
 * line is per account: work data is fine in the account your company gave
 * you and never in a personal one. */

export interface GradeResult {
  verdict: Verdict;
  findings: { text: string; cls: DataClass; why: string }[];
  rewrite: string;
  coach: string;
  counts: Record<DataClass, number>;
  source: "rules" | "model";
}

export const WHY: Record<Account, Record<DataClass, string>> = {
  work: {
    P: "Already public. Fine anywhere.",
    I: "Your company's own working detail. Fine in your company's account.",
    C: "A client or a person could be identified. Fine in your company's account when the task needs it.",
    R: "Health, pay, bank details or a client secret. Only if your company says so.",
  },
  personal: {
    P: "Already public. Fine anywhere.",
    I: "Work detail. Nothing from work goes into a personal account.",
    C: "A client or a person could be identified. Never in a personal account.",
    R: "Health, pay, bank details or a client secret. Never in a personal account.",
  },
};

export const COACH: Record<Account, Record<Verdict, string>> = {
  work: {
    ok: "Your company's account is there for work like this, and nothing here needs a yes from your company first. Cleared.",
    warn: "Check this one before it goes in, even in your company's account.",
    crit: "Health, pay, bank details and client secrets go into your company's account only if your company says so. Leave them out, or ask your manager or IT team first.",
  },
  personal: {
    ok: "Nothing from work went in. Cleared.",
    warn: "This is a personal account, so nothing from work goes in, not even an invoice number. Use a placeholder, or move to your company's account.",
    crit: "This is a personal account, so client and personal details never go in. Paying for it yourself does not change that. If this were real, you would tell your manager or IT team.",
  },
};

export const VERDICT_LINES: Record<Account, Record<Verdict, string>> = {
  work: {
    ok: "Fine in your company's account.",
    warn: "Check this before it goes in.",
    crit: "This needs a yes from your company first.",
  },
  personal: {
    ok: "Nothing from work went in.",
    warn: "Work detail went into a personal account.",
    crit: "Client or personal data went into a personal account.",
  },
};

/* The company account is where both live practices run, so it is the
 * default reading. Pass the account when it can be personal. */
export const DEFAULT_WHY = WHY.work;
export const DEFAULT_COACH = COACH.work;
export const VERDICT_LINE = VERDICT_LINES.work;
