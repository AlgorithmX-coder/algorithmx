import { NextRequest } from "next/server";
import { hasEntitlement } from "@/app/lib/entitlements";
import { CYBER_AWARENESS_SLUG, getEnrolment } from "@/app/lib/aiCleared";
import { summariseRequest } from "@/app/lib/summariseRoute";

/* POST /api/cyber-awareness/summarise
 * "Summarise to notes" on a Cyber Awareness Learn screen: the learner
 * highlights lesson text and this condenses it into a short revision note,
 * streamed back as plain text. The player then saves it to the learner's
 * notes (app/api/ai-fluent/notes?course=cyber-awareness).
 *
 * The same note maker as Cyber Pro's (app/lib/summariseRoute.ts): signed
 * in, counted against the daily model allowance, and the tidied highlight
 * when the model is unavailable. Access is the course's own: the Cyber
 * Awareness entitlement and an enrolment, as the course home checks
 * (app/cyber-awareness/course/page.tsx). */

export const runtime = "nodejs";

async function holdsCyberAwareness(userId: string): Promise<boolean> {
  const [entitled, enrolment] = await Promise.all([hasEntitlement(userId, CYBER_AWARENESS_SLUG), getEnrolment(userId, "cyber-awareness")]);
  return entitled && !!enrolment;
}

export async function POST(req: NextRequest) {
  return summariseRequest(req, {
    hasAccess: holdsCyberAwareness,
    noAccess: "Cyber Awareness is not on your account.",
    course: "CYBER_AWARENESS",
    logTag: "[cyber-awareness/summarise]",
  });
}
