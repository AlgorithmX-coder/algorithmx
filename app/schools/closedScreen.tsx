import AccessClosed from "./AccessClosed";
import TrialEnded from "./TrialEnded";
import { closedReason, type ClosableOrg } from "@/app/lib/schoolClosed";
import type { SchoolChoice } from "@/app/lib/schoolChoice";

/**
 * The screen a closed school gets, or null when it is open. Every page behind
 * the school sign-in asks this, not just the first one a teacher lands on.
 */
export function closedScreen(
  school: ClosableOrg & { orgId: string; orgName: string; schools: SchoolChoice[] },
) {
  const why = closedReason(school);
  if (!why) return null;
  const common = { orgName: school.orgName, schools: school.schools, currentOrgId: school.orgId };
  return why === "revoked" ? <AccessClosed {...common} /> : <TrialEnded {...common} trialExpiresAt={school.trialExpiresAt!} />;
}
