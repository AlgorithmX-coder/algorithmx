/**
 * The one letterhead every school email is written on: the Cyber School
 * lockup on a dark band across the top of a white card, one button, the
 * address in full underneath it.
 *
 * Tables and inline styles only, because that is what a mail client can be
 * relied on to draw. The lockup is an image with its own width and height
 * and a spoken name, so a client that blocks images still says who wrote.
 * Every value that came from a person is escaped by the caller.
 */
import { ADMISSIONS_EMAIL, ADMISSIONS_FROM } from "./mailSenders";

const SITE = "https://algorithmx.io";
/* Email clients load the logo from the live site, whichever host sent it. */
const LOGO = `${SITE}/schools/email-lockup-dark.png`;
/* The logo stands on its own dark band, because mail apps in dark mode repaint
   light grounds and leave pictures alone: a logo made for a light ground ends
   up in a pale box. The picture is transparent. The flat gradient repeats the
   colour for apps that repaint a plain background colour. email-lockup.png
   stays in public/ for emails already sent. */
const BAND = "#0b1020";

const FONT = "Inter,'Segoe UI',Helvetica,Arial,sans-serif";

/** Where a school writes in. Never a person: staff change, an address does
 *  not, and a teacher should not be replying to whoever happened to set
 *  their school up. Lives with the letterhead so every school email, and
 *  schoolOps.ts, reads it from one place. */
export const SCHOOLS_EMAIL = ADMISSIONS_EMAIL;

/** Who school emails come FROM (owner, 2026-12-30: "sent from admissions").
 *  Same verified domain as the site's support@ sender. The address lives in
 *  mailSenders.ts, shared with the company onboarding email. */
export const SCHOOLS_FROM = ADMISSIONS_FROM;

/** A picture of a real screen, served from public/schools/email/. */
export interface MailShot {
  /** File name in public/schools/email/, without .png. */
  file: string;
  /** What the picture shows, for a client that blocks images. Plain text. */
  alt: string;
  /** The line under the picture, already escaped, as HTML. */
  caption: string;
}

/* Full card width, its own width given so a client that blocks images keeps
   the layout, a thin border so a white screen does not melt into the white
   card, and the caption underneath. Loaded from the live site, like the
   logo, whichever host sent the email. */
function shot(s: MailShot): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px"><tr><td style="border:1px solid #d3dbe7;border-radius:12px;overflow:hidden;line-height:0;font-size:0"><img src="${SITE}/schools/email/${s.file}.png" width="522" alt="${s.alt.replace(/"/g, "&quot;")}" style="display:block;width:100%;max-width:522px;height:auto;border:0;border-radius:12px"></td></tr><tr><td style="padding:7px 2px 0;font:400 13px/1.5 ${FONT};color:#5b6578">${s.caption}</td></tr></table>`;
}
const MONO = "'JetBrains Mono',ui-monospace,Consolas,Menlo,monospace";

export function schoolMail(m: {
  /** Upper-cased line over the headline. */
  eyebrow: string;
  headline: string;
  /** Paragraphs, already escaped, as HTML. */
  body: string[];
  button: string;
  link: string;
  /** The quiet line under the button. */
  after: string;
  /** Optional numbered how-it-works sections after the button, each with
      a title, rows of already-escaped HTML, and pictures of the screens. */
  guide?: { title: string; rows: string[]; shots?: MailShot[]; note?: string }[];
}): string {
  const p = (html: string, size = 16, colour = "#2b3346") => `<p style="margin:0 0 14px;font:400 ${size}px/1.6 ${FONT};color:${colour}">${html}</p>`;
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"></head>
<body style="margin:0;padding:0;background:#eef2f8">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef2f8"><tr><td align="center" style="padding:34px 16px 40px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
    <tr><td bgcolor="${BAND}" style="background:${BAND};background-image:linear-gradient(${BAND},${BAND});border-radius:24px 24px 0 0;padding:25px 38px 19px 32px"><a href="${SITE}/schools" style="text-decoration:none;color:#eaf1ff;font:700 15px/1.3 ${MONO};letter-spacing:2px"><img src="${LOGO}" width="212" height="52" alt="CYBER SCHOOL by AlgorithmX" style="display:block;border:0;width:212px;height:52px"></a></td></tr>
    <tr><td style="height:5px;line-height:5px;font-size:0;background:#0a9cc0;background-image:linear-gradient(90deg,#0a9cc0 0%,#7c5cff 52%,#e01fb8 100%)">&nbsp;</td></tr>
    <tr><td style="background:#ffffff;border:1px solid #c9d2e0;border-top:0;border-radius:0 0 24px 24px;padding:38px 38px 32px">
      <p style="margin:0 0 14px;font:700 11px/1.4 ${MONO};letter-spacing:2px;color:#0a7085;text-transform:uppercase">// ${m.eyebrow}</p>
      <h1 style="margin:0 0 18px;font:700 31px/1.12 'Space Grotesk',${FONT};letter-spacing:-.6px;color:#0b1020">${m.headline}</h1>
      ${m.body.map((b) => p(b)).join("")}
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 24px"><tr><td style="border-radius:999px;background:#0a7085"><a href="${m.link}" style="display:inline-block;padding:17px 32px;font:600 16px/1 ${FONT};color:#ffffff;text-decoration:none;border-radius:999px">${m.button}</a></td></tr></table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px"><tr><td style="background:#effbfd;border:1px solid #bfe3ea;border-radius:14px;padding:14px 16px;font:400 13.5px/1.55 ${FONT};color:#4f5a6c">Or copy this link:<br><a href="${m.link}" style="color:#075464;font:600 13px/1.55 ${MONO};word-break:break-all">${m.link}</a></td></tr></table>
      ${(m.guide ?? [])
        .map(
          (g) => `<h2 style="margin:28px 0 10px;font:700 18px/1.3 'Space Grotesk',${FONT};color:#0b1020">${g.title}</h2><ul style="margin:0 0 12px;padding-left:22px">${g.rows.map((r) => `<li style="margin:0 0 9px;font:400 15px/1.6 ${FONT};color:#2b3346">${r}</li>`).join("")}</ul>${(g.shots ?? []).map(shot).join("")}${g.note ? p(g.note, 14, "#4f5a6c") : ""}`,
        )
        .join("")}
      ${p(m.after, 14, "#4f5a6c")}
    </td></tr>
    <tr><td style="padding:20px 6px 0;font:400 12.5px/1.6 ${FONT};color:#5b6578">Cyber School by AlgorithmX &middot; <a href="${SITE}/schools" style="color:#0a7085">algorithmx.io/schools</a></td></tr>
  </table>
</td></tr></table>
</body>
</html>`;
}
