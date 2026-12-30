"use client";

import { useState } from "react";
import { trackGoal } from "@/app/lib/plausible";
import { DIAL_COUNTRIES, PHONE_RE, dialCountry, dialOptionLabel, joinPhone } from "@/app/lib/dialCodes";
import { useDialIso } from "@/app/components/enquiry/useDialIso";

/**
 * The one form on /schools, restyled for the Hologram Campus page (glass
 * fields, cyan focus rings, a segmented phase control). A copy of
 * app/schools/EnquiryForm.tsx with the inline styles replaced by classes in
 * schools.css: same fields, same options, same honeypot, same validation,
 * same loading / success / error states, and the same POST body to
 * /api/schools/enquiry. The API contract is unchanged.
 */

const ROLES = [
  ["head", "Headteacher or principal"],
  ["slt", "Deputy head or SLT"],
  ["computing", "Computing or online-safety lead"],
  ["teacher", "Class teacher"],
  ["it", "IT or network manager"],
  ["leader", "Group leader, tutor or organiser"],
  ["other", "Other"],
] as const;

const SIZES = [
  ["u100", "Under 100 children"],
  ["100-300", "100 to 300 children"],
  ["300-600", "300 to 600 children"],
  ["600+", "600+ children"],
] as const;

type Form = {
  name: string;
  email: string;
  phone: string;
  school: string;
  role: string;
  phase: "primary" | "secondary" | "both";
  size: string;
  message: string;
  website: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function HoloEnquiryForm({ defaultPhase }: { defaultPhase: "primary" | "secondary" }) {
  /* `phone` holds the number as typed; the country code is picked beside it
     and the two are joined into one string ("+44 7700 900123") on send. */
  const [f, setF] = useState<Form>({ name: "", email: "", phone: "", school: "", role: "", phase: defaultPhase, size: "", message: "", website: "" });
  const [dialIso, setDialIso] = useDialIso();
  const dial = dialCountry(dialIso);
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState("");

  /* the phase picker higher up the page re-defaults the form's phase
     (state adjusted during render, the React-sanctioned way to follow a prop) */
  const [seenDefault, setSeenDefault] = useState(defaultPhase);
  if (seenDefault !== defaultPhase) { setSeenDefault(defaultPhase); setF((p) => ({ ...p, phase: defaultPhase })); }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    if (state === "error") setState("idle");
  };

  function fail(msg: string) { setState("error"); setError(msg); }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "loading" || state === "success") return;
    if (f.name.trim().length < 2) return fail("Please tell us your name.");
    if (!EMAIL_RE.test(f.email)) return fail("Please enter a valid email address.");
    const phone = joinPhone(dial.dial, f.phone);
    if (!phone) return fail("Please add a phone number we can call you on.");
    if (!PHONE_RE.test(phone)) return fail("Please check the phone number and try again.");
    if (f.school.trim().length < 2) return fail("Please tell us the name of your school or group.");
    setState("loading");
    setError("");
    try {
      const res = await fetch("/api/schools/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, phone }) });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Something went wrong. Please try again.");
      }
      trackGoal("School Enquiry");
      setState("success");
    } catch (err) {
      fail(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  if (state === "success") {
    return (
      <div className="glass success" role="status">
        <div className="eyeb">Received</div>
        <h3>Thanks, {f.name.trim().split(" ")[0]}.</h3>
        <p>Our onboarding officer will be in touch at {f.email} within two working days with next steps for {f.school.trim()}.</p>
      </div>
    );
  }

  return (
    <form className="form glass" onSubmit={onSubmit} noValidate aria-label="Enquiry form">
      <div className="fgrid">
        <div className="field">
          <label htmlFor="sch-name">Your name</label>
          <input id="sch-name" value={f.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" required />
        </div>
        <div className="field">
          <label htmlFor="sch-email">Email</label>
          <input id="sch-email" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" required />
        </div>
        <div className="field">
          <label htmlFor="sch-phone">Phone number</label>
          {/* The real <select> sits invisibly over its short face ("GB +44"), so
              the closed picker stays narrow and phones still open their own list. */}
          <div className="phrow">
            <div className="phdial">
              <span aria-hidden="true"><b>{dial.iso}</b> {dial.dial}</span>
              <select id="sch-dial" aria-label="Country code" value={dial.iso} onChange={(e) => { setDialIso(e.target.value); if (state === "error") setState("idle"); }}>
                {DIAL_COUNTRIES.map((c) => <option key={c.iso} value={c.iso}>{dialOptionLabel(c)}</option>)}
              </select>
            </div>
            <input id="sch-phone" type="tel" inputMode="tel" placeholder="7700 900123" value={f.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel-national" maxLength={25} aria-describedby="sch-phone-help" required />
          </div>
          <span className="phhelp" id="sch-phone-help">So we can call you back.</span>
        </div>
        <div className="field">
          <label htmlFor="sch-school">School or group</label>
          <input id="sch-school" value={f.school} onChange={(e) => set("school", e.target.value)} autoComplete="organization" required />
        </div>
        <div className="field">
          <label htmlFor="sch-role">Your role</label>
          <select id="sch-role" value={f.role} onChange={(e) => set("role", e.target.value)}>
            <option value="">Choose one</option>
            {ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="sch-size">Number of children</label>
          <select id="sch-size" value={f.size} onChange={(e) => set("size", e.target.value)}>
            <option value="">Choose one</option>
            {SIZES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        {/* A row of its own since the phone field went in, so the grid stays two by two. */}
        <div className="field span">
          <span className="lab" id="sch-phase-label">Age group</span>
          <div role="radiogroup" aria-labelledby="sch-phase-label" className="radios">
            {(["primary", "secondary", "both"] as const).map((p) => (
              <button key={p} type="button" role="radio" aria-checked={f.phase === p} onClick={() => set("phase", p)} className={f.phase === p ? "on" : ""}>{p}</button>
            ))}
          </div>
        </div>
        <div className="field span">
          <label htmlFor="sch-message">Anything else (optional)</label>
          <textarea id="sch-message" value={f.message} onChange={(e) => set("message", e.target.value)} maxLength={2000} />
        </div>
        {/* Honeypot: hidden from people, filled by bots. */}
        <div aria-hidden className="hp">
          <label htmlFor="sch-website">Website</label>
          <input id="sch-website" tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => set("website", e.target.value)} />
        </div>
      </div>

      <div className="frow">
        <button className="btn primary" type="submit" disabled={state === "loading"} aria-busy={state === "loading"}>
          {state === "loading" ? "Sending…" : "Send enquiry"}
        </button>
        <span className="help">Our onboarding officer will be in touch within two working days.</span>
      </div>

      {state === "error" && <p role="alert" className="ferr">{error}</p>}
    </form>
  );
}
