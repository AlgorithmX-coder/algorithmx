"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/app/lib/auth";
import { getHeadContext } from "@/app/lib/schoolHead";
import { renewStaffLink, setStaffLinkLock } from "@/app/lib/staffLink";
import { closedReason } from "@/app/lib/schoolClosed";
import { removeStaff } from "@/app/lib/staffRemove";

/* ── The one staff join link ─────────────────────────────────────────
   The signed-in person must hold the
   licence at the school they are looking at, checked here and not trusted
   from the page. */

export type StaffLinkResult = { ok: true } | { ok: false; error: string };

export async function removeStaffAction(userId: string): Promise<StaffLinkResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sign in again." };
  const head = await getHeadContext(session.user.id);
  if (!head) return { ok: false, error: "Only whoever holds the licence can remove staff." };
  if (closedReason(head)) return { ok: false, error: "This account is closed." };

  const done = await removeStaff({ orgId: head.orgId, headId: session.user.id, userId: String(userId) });
  if (!done.ok) {
    return {
      ok: false,
      error: done.error === "not_staff"
        ? "They have already been removed."
        : "Whoever holds the licence cannot be removed here. Email admissions@algorithmx.co.uk.",
    };
  }
  revalidatePath("/schools/overview");
  revalidatePath("/schools/classes");
  return { ok: true };
}

export async function renewStaffLinkAction(): Promise<StaffLinkResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sign in again." };
  const head = await getHeadContext(session.user.id);
  if (!head) return { ok: false, error: "Only whoever holds the licence can change the link." };
  if (closedReason(head)) return { ok: false, error: "This account is closed." };

  const link = await renewStaffLink(head.orgId);
  if (!link) return { ok: false, error: "We could not make a new link. Try again in a moment." };
  revalidatePath("/schools/overview");
  return { ok: true };
}

export async function setStaffLinkLockAction(locked: boolean): Promise<StaffLinkResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sign in again." };
  const head = await getHeadContext(session.user.id);
  if (!head) return { ok: false, error: "Only whoever holds the licence can change the link." };
  if (closedReason(head)) return { ok: false, error: "This account is closed." };

  const done = await setStaffLinkLock(head.orgId, locked === true);
  if (!done.ok) {
    return {
      ok: false,
      error: done.error === "no_domain"
        ? "Your own address is at a free email provider, so there is no school domain to limit the link to."
        : "We could not change the link. Try again in a moment.",
    };
  }
  revalidatePath("/schools/overview");
  return { ok: true };
}
