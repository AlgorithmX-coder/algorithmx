import { createHash } from "node:crypto";

/** An opaque tag for the signed-in account, for the Cyber Ops module tour's
 *  "seen" flag on this device (the same shape as Cyber Pro's and the school
 *  portal's), so the raw account id never reaches the browser's storage.
 *  Server only. */
export function opsTourAccount(userId: string): string {
  return createHash("sha256").update(`ops-tour:${userId}`).digest("hex").slice(0, 16);
}
