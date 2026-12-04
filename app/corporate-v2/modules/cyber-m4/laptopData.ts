import type { EdgeDownload, FakeUpdatePopup, NewsSite } from "@/app/corporate-v2/surfaces/web";

/* What the laptop's software shows, for Cyber Awareness Module 4. Every
 * word the learner reads in a spot comes from the manifest
 * (app/cyber-awareness/manifests/module4.ts, the "Your screen" view); the
 * test checks the screen's wording against it. Anything the manifest does
 * not give (the news story, the web address behind Update now, sizes,
 * version numbers, dates) is marked GUESS and is the same as the approved
 * surface galleries use (app/dev/corporate-v2/surfaces/web/demo.ts and
 * windows/SurfacesGallery.tsx), so the module and the gallery match. */

/* Spot 1: "Browser out of date. Your browser may be unsafe until you update
 * it. Update now." over a news site. */
export const POPUP: FakeUpdatePopup = { title: "Browser out of date", body: "Your browser may be unsafe until you update it.", button: "Update now" };
export const POPUP_HREF = "https://edge-update-check.example/download/MicrosoftEdgeUpdate.exe"; // GUESS

/* GUESS: the site and its stories. */
export const NEWS: NewsSite = {
  name: "The Evening Courier",
  sections: ["News", "Business", "Sport", "Weather", "Travel", "Opinion"],
  headline: "Rail operator adds later trains on weekday evenings from January",
  standfirst: "Extra services after 22:00 on the busiest commuter lines, the company says.",
  byline: "By our transport reporter",
  paragraphs: [
    "Passengers on the busiest evening routes will get two extra trains an hour after 22:00 from the start of January, the operator said today.",
    "The change follows a consultation that drew more than four thousand responses, most of them from people travelling home from late shifts.",
    "Weekend timetables are unchanged. A full list of the new departures will be published next month.",
  ],
  more: ["Council confirms dates for spring roadworks", "Five walks for a winter weekend", "Library extends opening hours"],
};
export const NEWS_TAB = {
  id: "news",
  title: "Rail operator adds later trains on weekday evenings | The Evening Courier",
  icon: `data:image/svg+xml;utf8,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='#b3121f'/><text x='8' y='12' font-family='Georgia' font-size='11' font-weight='700' fill='#fff' text-anchor='middle'>C</text></svg>")}`,
  url: "https://www.eveningcourier.example/news/transport/later-evening-trains",
};

/* Spot 2: "FreePDF Pro setup, half downloaded." */
export const DOWNLOAD: EdgeDownload = { id: "freepdf", name: "FreePDF Pro setup.exe", state: "downloading", progress: 0.5, sizeText: "4.3 MB/8.6 MB", timeLeft: "9 secs left" }; // GUESS: sizes

/* Spot 3: the colleague's chat, as the Teams toast shows it: the sender's
 * name, then the message in her words. */
export function chatOf(seen: string): { name: string; text: string } {
  return { name: seen.match(/^([^,]+),/)?.[1]?.trim() ?? "", text: seen.match(/"(.+)"/)?.[1] ?? "" };
}

/* Spot 4: Company Portal offering a new version of the chat app (Teams).
 * GUESS: version numbers, the brand colour and the device name. */
export const BRAND = "#1f3a5f";
export const TEAMS_UPDATE = { version: "25290.205.4069.4894", newVersion: "25306.804.4102.7193" };
export const PORTAL_NOTICE = "An update is available for Microsoft Teams";

/* Spot 6: the VPN. GUESS: gateway, time connected, address. */
export const VPN = { gateway: "London", duration: "00:42:13", address: "10.24.6.112" };

/* The clock reads 14:12, as the manifest's picture describes. */
export const CLOCK = "14:12";

const pad = (n: number) => String(n).padStart(2, "0");
const ukDate = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const daysBefore = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n);

/* Spot 5: "You have pressed Later every day for three weeks ... a week past"
 * the 14 days Cyber Essentials allows. Windows has no "postponed" wording,
 * so the screen shows it the real way: the updates are three weeks old and
 * the organisation's install-by date passed a week ago. */
export function laptopDates(now: Date): { date: string; deadline: string; updateMonth: string } {
  const released = daysBefore(now, 21);
  return { date: ukDate(now), deadline: ukDate(daysBefore(now, 7)), updateMonth: `${released.getFullYear()}-${pad(released.getMonth() + 1)}` };
}

/* The firm's name as its own software shows it, without "LLP" or "Ltd". */
export function shortFirm(name: string): string {
  return name.replace(/\s+(LLP|Ltd\.?|Limited|plc|PLC)$/, "").trim() || name;
}

export function firmInitials(name: string): string {
  return (
    shortFirm(name)
      .split(/\s+/)
      .filter((w) => /^[A-Za-z]/.test(w))
      .map((w) => w[0]!.toUpperCase())
      .join("")
      .slice(0, 3) || "PC"
  );
}

/* Invented, like every address in the course: marlowfenwick.example. */
export function firmDomain(name: string): string {
  return `${shortFirm(name).toLowerCase().replace(/[^a-z0-9]/g, "") || "firm"}.example`;
}
