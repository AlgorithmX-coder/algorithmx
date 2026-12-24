import { createHash } from "node:crypto";

/** An opaque tag for the signed-in adult, for the classes tour's "seen" flag
 *  on this device (the same shape as Cyber Pro's account tag), so the raw
 *  account id never reaches the browser's storage. Server only. */
export function schoolTourAccount(userId: string): string {
  return createHash("sha256").update(`school-tour:${userId}`).digest("hex").slice(0, 16);
}
