import { describe, expect, it } from "vitest";
import { MODULE_1 } from "./module1";
import { MODULE_2 } from "./module2";
import { MODULE_3 } from "./module3";
import { MODULE_4 } from "./module4";
import { MODULE_5 } from "./module5";
import { MODULE_6 } from "./module6";
import { MODULE_7 } from "./module7";
import { VENDORS } from "../content/vendors";

/* The account rule (build spec section 1): in the company's account, client
 * secrets, health records, pay and bank details go in only if the company
 * says so. Passwords are the only "never". So no sentence a learner reads
 * may say one of those never goes in, unless it is about a personal
 * account, where nothing from work goes in at all. */

const SENSITIVE = /\b(bank details|sort code|account number|salar(y|ies)|payroll|pay\b|health|medical|sickness|client secrets?|privileged|special category|restricted)\b/i;
const ABSOLUTE = /\b(never|under no circumstances|not even in your company'?s? account)\b/i;

function sentences(value: unknown): string[] {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "string") out.push(...v.split(/(?<=[.!?:;])\s+/));
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(value);
  return out;
}

function breaksAccountRule(value: unknown): string[] {
  return sentences(value).filter((s) => ABSOLUTE.test(s) && SENSITIVE.test(s) && !/personal|consumer|free tool|free AI|password/i.test(s));
}

describe("the account rule: passwords are the only never", () => {
  it("is caught by the check", () => {
    expect(breaksAccountRule({ why: "Bank details never enter a prompt." })).toHaveLength(1);
    expect(breaksAccountRule({ why: "Health detail never goes into a personal account." })).toHaveLength(0);
    expect(breaksAccountRule({ why: "Passwords never go in, even payroll ones." })).toHaveLength(0);
  });

  it("holds in every module, the final bank and the vendor facts", () => {
    expect(breaksAccountRule([MODULE_1, MODULE_2, MODULE_3, MODULE_4, MODULE_5, MODULE_6, MODULE_7, VENDORS])).toEqual([]);
  });
});
