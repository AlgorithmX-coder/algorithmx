/**
 * The one letterhead every school email is written on: the Cyber School
 * lockup, a white card on the light ground, one button, the address in full
 * underneath it.
 *
 * Tables and inline styles only, because that is what a mail client can be
 * relied on to draw. The lockup is an image with its own width and height
 * and a spoken name, so a client that blocks images still says who wrote.
 * Every value that came from a person is escaped by the caller.
 */
const SITE = "https://algorithmx.io";
/* Email clients load the logo from the live site, whichever host sent it. */
const LOGO = `${SITE}/schools/email-lockup.png`;

const FONT = "Inter,'Segoe UI',Helvetica,Arial,sans-serif";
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
      a title and rows of already-escaped HTML. */
  guide?: { title: string; rows: string[]; note?: string }[];
}): string {
  const p = (html: string, size = 16, colour = "#2b3346") => `<p style="margin:0 0 14px;font:400 ${size}px/1.6 ${FONT};color:${colour}">${html}</p>`;
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"></head>
<body style="margin:0;padding:0;background:#eef2f8">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef2f8"><tr><td align="center" style="padding:34px 16px 40px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
    <tr><td style="padding:0 4px 18px"><a href="${SITE}/schools" style="text-decoration:none;color:#14243a;font:700 15px/1.3 ${MONO};letter-spacing:2px"><img src="${LOGO}" width="212" height="52" alt="CYBER SCHOOL by AlgorithmX" style="display:block;border:0;width:212px;height:52px"></a></td></tr>
    <tr><td style="height:5px;line-height:5px;font-size:0;border-radius:24px 24px 0 0;background:#0a9cc0;background-image:linear-gradient(90deg,#0a9cc0 0%,#7c5cff 52%,#e01fb8 100%)">&nbsp;</td></tr>
    <tr><td style="background:#ffffff;border:1px solid #c9d2e0;border-top:0;border-radius:0 0 24px 24px;padding:38px 38px 32px">
      <p style="margin:0 0 14px;font:700 11px/1.4 ${MONO};letter-spacing:2px;color:#0a7085;text-transform:uppercase">// ${m.eyebrow}</p>
      <h1 style="margin:0 0 18px;font:700 31px/1.12 'Space Grotesk',${FONT};letter-spacing:-.6px;color:#0b1020">${m.headline}</h1>
      ${m.body.map((b) => p(b)).join("")}
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 24px"><tr><td style="border-radius:999px;background:#0a7085"><a href="${m.link}" style="display:inline-block;padding:17px 32px;font:600 16px/1 ${FONT};color:#ffffff;text-decoration:none;border-radius:999px">${m.button}</a></td></tr></table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px"><tr><td style="background:#effbfd;border:1px solid #bfe3ea;border-radius:14px;padding:14px 16px;font:400 13.5px/1.55 ${FONT};color:#4f5a6c">Or copy this link:<br><a href="${m.link}" style="color:#075464;font:600 13px/1.55 ${MONO};word-break:break-all">${m.link}</a></td></tr></table>
      ${(m.guide ?? [])
        .map(
          (g) => `<h2 style="margin:28px 0 10px;font:700 18px/1.3 'Space Grotesk',${FONT};color:#0b1020">${g.title}</h2><ul style="margin:0 0 12px;padding-left:22px">${g.rows.map((r) => `<li style="margin:0 0 9px;font:400 15px/1.6 ${FONT};color:#2b3346">${r}</li>`).join("")}</ul>${g.note ? p(g.note, 14, "#4f5a6c") : ""}`,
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
