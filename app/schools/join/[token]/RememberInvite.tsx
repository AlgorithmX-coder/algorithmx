"use client";

import { useEffect } from "react";
import { rememberInvite } from "./inviteCookie";

/**
 * Leaves the invitation's token with the browser while somebody goes off to
 * make an account, so the school door can offer to finish joining if they
 * come back by another route (app/lib/pendingSchoolInvite.ts says why).
 * Draws nothing.
 */
export default function RememberInvite({ token }: { token: string }) {
  useEffect(() => {
    rememberInvite(token);
  }, [token]);
  return null;
}
