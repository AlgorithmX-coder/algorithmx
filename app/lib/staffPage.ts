import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { isStaffUser } from "@/app/lib/aiClearedStaff";

/**
 * The staff check every page under /admin makes before it reads anything.
 *
 * The check in app/admin/layout.tsx is not enough on its own, and for a
 * while it was the only one. A layout and its page are rendered side by
 * side, so the page's data went out in the response even when the layout
 * turned the visitor away, and a request for the page part alone never ran
 * the layout at all (found 2026-11-30).
 *
 * Signed out goes to the sign-in. Signed in but not staff gets false, and
 * the page must draw nothing: the layout is already telling them so and
 * offering to switch account. staffPage.test.ts fails if a page under
 * /admin does not call this first. Never import from a client component.
 */
export async function staffPage(): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.id) redirect("/admin-login?callbackUrl=%2Fadmin");
  return isStaffUser(session.user.id);
}
