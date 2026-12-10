/* The browser half of app/lib/pendingSchoolInvite.ts. Client-safe: no
 * server imports. The name must match INVITE_COOKIE there (a test holds the
 * two together).
 *
 * The cookie holds the same token that is already in the address bar of the
 * invitation, and nothing else. Two weeks, only sent to /schools, and gone
 * the moment the join succeeds. */
export const INVITE_COOKIE_NAME = "ax_school_invite";

const TWO_WEEKS = 60 * 60 * 24 * 14;

export function inviteCookie(token: string, secure: boolean): string {
  return `${INVITE_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/schools; Max-Age=${TWO_WEEKS}; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export function clearedInviteCookie(): string {
  return `${INVITE_COOKIE_NAME}=; Path=/schools; Max-Age=0; SameSite=Lax`;
}

export function rememberInvite(token: string) {
  document.cookie = inviteCookie(token, window.location.protocol === "https:");
}

export function forgetInvite() {
  document.cookie = clearedInviteCookie();
}
