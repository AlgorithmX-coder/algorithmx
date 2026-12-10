import { notFound, redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { hasEntitlement } from "@/app/lib/entitlements";
import { DB_TO_PHASE, DB_TO_TRACK, defaultToolFor, firmViewOf, firstNameOf, getEnrolment } from "@/app/lib/aiCleared";
import { COURSES, type CourseSlug } from "@/app/ai-cleared/engine/courses";
import type { ModuleManifest } from "@/app/ai-cleared/engine/types";
import type { ModuleSummary } from "@/app/ai-cleared/manifests";
import Player from "@/app/corporate-v2/player/Player";
import { getAiTool } from "@/app/lib/aiTool";
import { isTool } from "@/app/corporate-v2/player/toolChoice";
import { aiRulesPanelForOrg } from "@/app/lib/firmAiRulesStore";

/* One live module page for the three workplace courses on the v2 player:
 * /ai-cleared/m/[n], /ai-fluent/m/[n] and /cyber-awareness/m/[n] each call
 * this with their own manifests. The same gate, firm view, track, course
 * map and resume point the old pages fed ClearedPlayer; the tool chip's
 * Change goes to the course's own picker (<base>/tool). Server only. */

export async function liveModulePage({
  course,
  raw,
  getModule,
  list,
}: {
  course: CourseSlug;
  raw: string;
  getModule: (n: number) => ModuleManifest | null;
  list: ModuleSummary[];
}) {
  const { base, home } = COURSES[course];
  const n = Number(raw);
  const manifest = Number.isInteger(n) ? getModule(n) : null;
  if (!manifest) notFound();

  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=${encodeURIComponent(`${base}/m/${n}`)}`);
  const userId = session.user.id;

  const [entitled, enrolment, savedTool] = await Promise.all([hasEntitlement(userId, course), getEnrolment(userId, course), getAiTool(userId)]);
  if (!entitled || !enrolment) redirect(home);

  const firm = firmViewOf(enrolment);
  /* The rules panel: the firm admin's own AI rules when they have set them,
   * otherwise the generic rule. Only the panel reads them; the lessons stay
   * generic and the firm is never named. */
  const aiRules = await aiRulesPanelForOrg(enrolment.org);
  const progress = new Map(enrolment.modules.map((m) => [m.module, m]));
  const mine = progress.get(n);
  /* The learner's tool on their record wins over this browser's pick in the
   * player: AI Fluent keeps it on the enrolment, AI Cleared and Cyber
   * Awareness on the account (UserPreference.aiTool). */
  const fluentTool = course === "ai-fluent" && isTool(enrolment.tool) ? enrolment.tool : undefined;
  const accountTool = fluentTool ?? savedTool ?? undefined;
  const courseMap = list.map((m) => ({ n: m.n, title: m.title, minutes: m.minutes, available: m.available, done: !!progress.get(m.n)?.completedAt }));

  return (
    <Player
      manifest={manifest}
      track={DB_TO_TRACK[enrolment.track]}
      firm={firm}
      firmTool={defaultToolFor(firm)}
      aiRules={aiRules}
      accountTool={accountTool}
      learnerName={firstNameOf(enrolment.user.name, enrolment.user.email)}
      courseMap={courseMap}
      initialPhase={mine && !mine.completedAt ? DB_TO_PHASE[mine.phase] : undefined}
      live
      exitHref={home}
      pickerHref={`${base}/tool`}
    />
  );
}
