import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import OnboardingWizard from "./OnboardingWizard";

/**
 * /onboarding: the Cyber Heroes welcome questions.
 *
 * A family grown-up sets up their child here (name, age, colour), exactly as
 * before. A school pupil gets the same screen on their first sign-in (owner,
 * 2026-12-04), with two differences: their name is the one their teacher
 * typed, shown rather than asked, and there is no age question, because the
 * privacy page promises schools we never ask a pupil's age or birthday.
 * Once a pupil has answered, they are not asked again.
 */
export default async function OnboardingPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (userId) {
    const pupil = await prisma.childProfile.findFirst({
      where: { userId, classId: { not: null } },
      orderBy: { createdAt: "asc" },
      select: { name: true, familyName: true, welcomedAt: true },
    });
    if (pupil) {
      if (pupil.welcomedAt) redirect("/dashboard");
      const fullName = [pupil.name, pupil.familyName].map((s) => s?.trim()).filter(Boolean).join(" ");
      return <OnboardingWizard pupil={{ name: pupil.name.trim(), fullName }} />;
    }
  }
  return <OnboardingWizard />;
}
