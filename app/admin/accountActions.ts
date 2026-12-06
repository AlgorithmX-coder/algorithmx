"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/app/lib/auth";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { prisma } from "@/app/lib/prisma";
import { cleanDisplayName } from "./greeting";

export type RenameState = { ok?: true; error?: string };

/* A staff member sets their own display name from the sidebar. Only ever
 * their own row: the id comes from the session, never from the form.
 * Nothing about the person is logged. */
export async function renameSelf(_prev: RenameState, formData: FormData): Promise<RenameState> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id || !(await isStaffUser(id))) return { error: "Not signed in as staff." };

  const name = cleanDisplayName(formData.get("name"));
  if (!name) return { error: "Use 1 to 60 characters." };

  await prisma.user.update({ where: { id }, data: { name } });
  revalidatePath("/admin", "layout");
  return { ok: true };
}
