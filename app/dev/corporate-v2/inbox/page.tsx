import Inbox from "@/app/corporate-v2/inbox/Inbox";

/* Dev-only (middleware 404s /dev in production). Corporate v2 showpiece
 * B: Cyber Awareness Module 2's "triage the inbox", with every message in
 * the real app it would arrive in. Nothing persists. */
export const metadata = { title: "Inbox · Corporate v2" };

export default function DevCorporateV2Inbox() {
  return <Inbox />;
}
