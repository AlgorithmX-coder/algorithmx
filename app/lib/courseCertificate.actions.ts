"use server";

import { auth } from "@/app/lib/auth";
import { certificateAvailable, isCourseCertificateKey } from "@/app/lib/courseCertificate";

/**
 * Whether the signed-in learner has a certificate for this course, by the
 * server's records alone (courseCertificate.ts certificateAvailable). For
 * the client screens that offer "Download your certificate" (a course home
 * or a finish screen running in the browser): they show the link only on a
 * yes. Reads, never issues; the certificate page and the PDF route check
 * again themselves. False for anyone signed out, any unknown course, and
 * any failure.
 */
export async function certificateEarned(course: string): Promise<boolean> {
  try {
    if (!isCourseCertificateKey(course)) return false;
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return false;
    return await certificateAvailable(userId, course);
  } catch {
    return false;
  }
}
