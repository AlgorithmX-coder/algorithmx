import { NextResponse } from "next/server";
import { sendEmail } from "@/app/lib/resend";
import { RULES, clientIp, hit, rateKey, tooManyResponse } from "@/app/lib/rateLimit";
import { prisma } from "@/app/lib/prisma";
import { opsAlert } from "@/app/lib/opsAlert";
import { roleLabel, sizeLabel } from "@/app/lib/schoolEnquiries";
import { PHONE_MAX, PHONE_RE } from "@/app/lib/dialCodes";

/**
 * POST /api/corporate/enquiry - the /corporate contact form.
 *
 * Same contract as the schools enquiry: validate, SAVE the lead (since
 * 2026-12-28 it lands in /admin/enquiries beside the school ones, kind
 * "company"), then email it with reply-to set to the enquirer. A lead that
 * was saved is never reported to the enquirer as lost, even if the email
 * fails: it is waiting in the console.
 *
 * We do not ask which AI tools a company uses (owner, 2026-12-15). A page
 * cached from before that may still send `tools`; it is ignored, never
 * read, logged or emailed.
 */
export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
}

export async function POST(req: Request) {
  /* This form sends email, so a script must not be able to use it as a
     mail cannon. Counted per IP, before anything else. */
  const limited = await hit(rateKey("corporate-enquiry-ip", clientIp(req)), RULES.publicFormIp);
  if (!limited.ok) return tooManyResponse(limited);

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const b = (raw ?? {}) as Record<string, unknown>;
  const str = (k: string, max = 200) =>
    typeof b[k] === "string" ? (b[k] as string).trim().slice(0, max) : "";

  // Honeypot: real users never see this field. Pretend success to bots.
  if (str("website")) return NextResponse.json({ ok: true });

  const name = str("name");
  const email = str("email");
  const company = str("company");
  const role = str("role");
  const size = str("size");
  const message = str("message", 2000);
  /* Required (owner, 2026-12-29: "we need a number from them so we can call
     them"). The form sends one string, country code first: "+44 7700 900123". */
  const phone = str("phone", PHONE_MAX);

  if (name.length < 2) {
    return NextResponse.json({ error: "Please tell us your name." }, { status: 400 });
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Please enter a valid work email address." }, { status: 400 });
  }
  if (!phone) {
    return NextResponse.json({ error: "Please add a phone number we can call you on." }, { status: 400 });
  }
  if (!PHONE_RE.test(phone)) {
    return NextResponse.json({ error: "Please check the phone number and try again." }, { status: 400 });
  }
  if (company.length < 2) {
    return NextResponse.json({ error: "Please tell us the name of your company." }, { status: 400 });
  }
  const record = {
    name,
    email,
    phone,
    company,
    role: roleLabel(role, "company"),
    size: sizeLabel(size, "company"),
    message,
    at: new Date().toISOString(),
  };
  // Still logged: the one record that survives the database being broken.
  console.log("[corporate-enquiry]", JSON.stringify(record));

  /* THE LEAD IS SAVED BEFORE ANYTHING IS SENT, raw form keys and all, the
     same as the schools form. */
  let savedId: string | null = null;
  try {
    const saved = await prisma.schoolEnquiry.create({
      data: {
        kind: "company",
        name,
        email,
        school: company,
        role: role || null,
        size: size || null,
        message: message || null,
        phone,
      },
      select: { id: true },
    });
    savedId = saved.id;
  } catch (err) {
    console.error("[corporate-enquiry] save failed", err);
    await opsAlert({ what: "Company enquiry could not be saved", detail: { company, email, name }, error: err });
  }

  const to =
    process.env.CORPORATE_ENQUIRY_TO ?? process.env.SCHOOLS_ENQUIRY_TO ?? "admissions@algorithmx.co.uk";
  const subject = `AI Cleared enquiry: ${company} (${record.size})`;
  const rows: Array<[string, string]> = [
    ["Name", name],
    ["Email", email],
    ["Phone", phone],
    ["Firm", company],
    ["Role", record.role],
    ["Headcount", record.size],
    ["Message", message || "(none)"],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n");
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#04050d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e8edff;">
  <div style="max-width:560px;margin:0 auto;background:#0f1530;border:1px solid rgba(125,240,255,0.32);border-radius:16px;padding:24px;">
    <div style="font-size:11px;letter-spacing:4px;text-transform:uppercase;color:#7df0ff;font-weight:800;margin-bottom:12px;">AI Cleared enquiry</div>
    <h1 style="margin:0 0 16px;font-size:20px;">${esc(company)}</h1>
    <table cellpadding="0" cellspacing="0" style="width:100%;font-size:14px;line-height:1.5;">
      ${rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:6px 12px 6px 0;color:#8fa0c8;vertical-align:top;white-space:nowrap;">${esc(k)}</td><td style="padding:6px 0;white-space:pre-wrap;">${esc(v)}</td></tr>`,
        )
        .join("")}
    </table>
    <p style="margin:18px 0 0;font-size:12px;color:#8fa0c8;">Reply to this email to answer ${esc(name)} directly.</p>
  </div></body></html>`;

  try {
    await sendEmail({ to, subject, html, text, replyTo: email });
    if (savedId) {
      await prisma.schoolEnquiry
        .update({ where: { id: savedId }, data: { emailed: true } })
        .catch((err: unknown) => console.error("[corporate-enquiry] emailed flag failed", err));
    }
  } catch (err) {
    console.error("[corporate-enquiry] email failed", err);
    if (!savedId) {
      return NextResponse.json(
        { error: "We couldn't send your enquiry just now. Please email admissions@algorithmx.co.uk and we'll pick it up." },
        { status: 502 },
      );
    }
    await opsAlert({
      what: "Company enquiry saved but the email failed",
      detail: { company, email, name, enquiry: savedId, inbox: to },
      error: err,
    });
  }

  return NextResponse.json({ ok: true });
}
