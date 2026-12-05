import { prisma } from "@/app/lib/prisma";
import { SMOKE_DOMAIN, WEEKS, WEEK_MS, bucket } from "../overviewData";

/* The database half of the Analytics tab: who has signed up and who has
 * asked about schools. Counts only, every one of them cheap, all at once.
 * The tab is for marketing, so nothing here reads a purchase or a price.
 * Never import from a client component. */

const DAY_MS = 86400000;

export interface PeopleStats {
  signUps: { last30: number; allTime: number; series: number[] };
  pupils: number;
  enquiries: { last30: number; allTime: number; waiting: number };
}

/* Everyone who made an account for themselves: individuals, parents,
   teachers and firm leads. Pupils are made by their school and staff are
   us, so both are left out, and so are the CI smoke runs. */
export const SIGN_UP_WHERE = {
  role: { notIn: ["staff", "pupil"] },
  email: { not: { endsWith: SMOKE_DOMAIN } },
};

/* An enquiry from a smoke run is not a lead either. */
const ENQUIRY_WHERE = { email: { not: { endsWith: SMOKE_DOMAIN } } };

export async function getPeopleStats(now: number = Date.now()): Promise<PeopleStats> {
  const since30 = new Date(now - 30 * DAY_MS);
  const since12w = new Date(now - WEEKS * WEEK_MS);

  const [signUpsAll, signUps30, recentSignUps, pupils, enquiriesAll, enquiries30, waiting] = await Promise.all([
    prisma.user.count({ where: SIGN_UP_WHERE }),
    prisma.user.count({ where: { ...SIGN_UP_WHERE, createdAt: { gte: since30 } } }),
    prisma.user.findMany({ where: { ...SIGN_UP_WHERE, createdAt: { gte: since12w } }, select: { createdAt: true } }),
    /* A pupil is the account a school makes for a child (schoolClasses.ts). */
    prisma.user.count({ where: { role: "pupil" } }),
    prisma.schoolEnquiry.count({ where: ENQUIRY_WHERE }),
    prisma.schoolEnquiry.count({ where: { ...ENQUIRY_WHERE, createdAt: { gte: since30 } } }),
    prisma.schoolEnquiry.count({ where: { ...ENQUIRY_WHERE, handledAt: null } }),
  ]);

  return {
    signUps: { last30: signUps30, allTime: signUpsAll, series: bucket(recentSignUps.map((u) => u.createdAt), now) },
    pupils,
    enquiries: { last30: enquiries30, allTime: enquiriesAll, waiting },
  };
}
