/* Signing in on the practice web: the HR site's own sign-in page (with a
 * forced password change and a sign-in request to the phone), and the
 * lookalike sign-in pages a scam email's link opens. Addresses only, and
 * what each page is called. Every lookalike is a made-up .example address:
 * none is a real site. No React here. */

/** Northfield HR's sign-in page (the HR site's host, as in edgeController). */
export const HR_SIGNIN = "https://hr.northfieldsupplies.example/sign-in";

/** Who Jordan is, for the password rules (own name, company name). */
export const ME_FOR_PASSWORDS = { first: "Jordan", last: "Miles", company: ["northfield", "supplies"] };

/** The lookalike sign-in pages, by host. A scam email's link opens one. */
export const LOOKALIKE_HOSTS = ["login.microsoft365-account-check.example"];

export const isLookalike = (url: string) => {
  const host = url.replace(/^https?:\/\//, "").split("/")[0].toLowerCase();
  return LOOKALIKE_HOSTS.includes(host);
};
export const isHrSignIn = (url: string) => url.split("?")[0] === HR_SIGNIN;

export function secureTitle(url: string): string {
  if (isHrSignIn(url)) return "Sign in - Northfield HR";
  return "Sign in to your account";
}

/** The sign-in stages on the HR site. */
export type SignInStage = "password" | "change" | "again" | "mfa" | "done";

export interface SignInTab {
  url: string;
  stage: SignInStage;
  /** What is typed, in memory only while the page is open: never saved. */
  password: string;
  current: string;
  next: string;
  confirm: string;
  error: string | null;
  /** The sign-in request waiting on the phone. */
  promptId?: string;
}

export interface FakeTab {
  url: string;
  stage: "email" | "password" | "caught";
  typedEmail: boolean;
  typedPassword: boolean;
}
