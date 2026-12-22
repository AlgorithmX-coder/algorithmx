import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { WhatsAppChat } from "./WhatsApp";

/* Tester, 22 Dec (Module 3, the WhatsApp "IT Service Desk"): Block worked
 * but nothing showed the sender was blocked. A blocked chat now says so,
 * as WhatsApp does, and Block becomes Unblock. */
const chat = (blocked?: boolean) =>
  renderToStaticMarkup(<WhatsAppChat number="07700 900631" name="IT Service Desk" blocked={blocked} messages={[{ id: "m1", from: "them", time: "10:08", text: "Hi, IT here." }]} />);

describe("a blocked WhatsApp sender", () => {
  it("shows WhatsApp's notice and an Unblock button once blocked", () => {
    const html = chat(true);
    expect(html).toContain("You blocked this contact. Tap to unblock.");
    expect(html).toMatch(/<button[^>]*>Unblock<\/button>/);
    expect(html).not.toMatch(/<button[^>]*class="iph-wa-red"[^>]*>Block<\/button>/);
  });
  it("shows Block and no notice before", () => {
    for (const html of [chat(false), chat()]) {
      expect(html).not.toContain("You blocked this contact");
      expect(html).toMatch(/<button[^>]*class="iph-wa-red"[^>]*>Block<\/button>/);
    }
  });
  it("is kept by Module 3 while the chat is shut, and cleared for the next moment", () => {
    const s = readFileSync("app/corporate-v2/modules/cyber-m3/PhonePractice.tsx", "utf8");
    expect(s).toMatch(/blocked=\{waBlocked\}\s+onBlock=\{\(\) => setWaBlocked\(true\)\}\s+onUnblock=\{\(\) => setWaBlocked\(false\)\}/);
    expect(s).toMatch(/const goTo = useCallback\(\(i: number\) => \{[\s\S]*?setWaBlocked\(false\);[\s\S]*?\}, \[\]\);/);
  });
});
