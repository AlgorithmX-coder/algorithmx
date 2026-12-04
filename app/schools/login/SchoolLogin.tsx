"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { PUPIL_LOCKED_CODE, PUPIL_TOO_MANY } from "@/app/lib/rateLimitWords";
import { SchoolLockup } from "@/app/components/school-house/SchoolHouse";
import { switchDeviceOwner } from "@/app/lib/deviceOwner";
import PicturePassword from "./PicturePassword";
import { CodeKeysArt, NetworkArt } from "./DoorArt";
import "./school-login.css";

/**
 * /schools/login - the front door for schools and organisations. Two doors:
 *
 *  - Adults use the normal account sign-in (their accounts are created when
 *    they claim the invite we email during onboarding).
 *  - Children enter the class code printed on their login card, pick their
 *    own name, and tap three pictures. Nothing on this page ever holds an
 *    email address for a child; the pupil provider resolves the account on
 *    the server from the profile id alone.
 *
 * The look is the /schools landing page's (school-login.css): two of its
 * cards, deliberately different temperatures, cool and warm, so a child can
 * tell which half is theirs from across a classroom before reading a word.
 */

const CODE_RE = /^[A-Z0-9]{2,8}(-[A-Z0-9]{1,4})?$/;

const WARN = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></svg>
);
const INFO = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
);
const BACK_ARROW = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);
const GO = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

/* A colour to find your own name by, the same every time: worked out from the
   account, so it does not move when somebody joins the class. */
const DISCS = ["#0a7085", "#7c5cff", "#c2410c", "#0e7a45", "#b4237f", "#1d4ed8", "#8a5400", "#0f766e"];
function discFor(id: string): string {
  let n = 0;
  for (const ch of id) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return DISCS[n % DISCS.length];
}

/** "Tom Reed" -> "TR", "Tom Reed (2)" -> "TR", "Tom" -> "T". */
function initialsOf(name: string): string {
  return name.split(/\s+/).filter((w) => /^\p{L}/u.test(w)).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase();
}

const NEXT = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
);

export default function SchoolLogin({ initialCode = null }: { initialCode?: string | null }) {
  const [code, setCode] = useState(initialCode ? initialCode.toUpperCase() : "");
  const [msg, setMsg] = useState<null | { kind: "warn" | "info"; text: string }>(null);

  /* The three steps a child goes through: the code off their card, their own
     name from the list, then three pictures. */
  const [lookup, setLookup] = useState<null | {
    className: string;
    pupils: { id: string; name: string; colour: string; needsSetup: boolean }[];
  }>(null);
  const [chosen, setChosen] = useState<null | { id: string; name: string; needsSetup: boolean }>(null);
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  /* One lookup, two ways in: the child typing the code, and the short
     link /c/ABCD-EFG that a teacher puts on the board, which arrives as
     ?class= and runs this on arrival so the child never types at all. */
  const findClass = useCallback(async (raw: string) => {
    const c = raw.trim().toUpperCase();
    if (!CODE_RE.test(c)) {
      setMsg({ kind: "warn", text: "Type the code exactly as it is on your card, like OAK-4." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/schools/class", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: c }),
      });
      if (res.status === 429) {
        setMsg({ kind: "warn", text: PUPIL_TOO_MANY });
        return;
      }
      if (!res.ok) {
        setMsg({ kind: "info", text: "That class is not open right now. If the code matches your card, ask your teacher." });
        return;
      }
      const found = await res.json();
      if (!found.pupils?.length) {
        setMsg({ kind: "info", text: "Nobody is in that class yet. Ask your teacher to add you." });
        return;
      }
      setLookup(found);
    } catch {
      setMsg({ kind: "warn", text: "Something went wrong. Try again in a moment." });
    } finally {
      setBusy(false);
    }
  }, []);

  const onPupilSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void findClass(code);
  };

  /* Arrived by the short link: find the class straight away, so the first
     thing on screen is the list of names rather than a box to type in. */
  useEffect(() => {
    /* a fetch on arrival, not derived state: the lookup sets busy and the result as it goes */
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (initialCode) void findClass(initialCode);
  }, [initialCode, findClass]);

  const onPictures = async (sequence: string[]) => {
    if (!chosen) return;
    setBusy(true);
    setAuthError(null);
    const res = await signIn("pupil", {
      childProfileId: chosen.id,
      sequence: JSON.stringify(sequence),
      redirect: false,
    });
    setBusy(false);
    if (res?.error) {
      setAuthError(res.code === PUPIL_LOCKED_CODE ? PUPIL_TOO_MANY : "Those were not your three pictures. Have another go, or ask your teacher.");
      return;
    }
    /* Straight to their own work, which is what they came for. The course
       is whichever one their class runs, so the destination is worked out
       server-side by /schools/play rather than hardcoded here: this used
       to be "/cyberhq", which sent an Explorers or Ops class to the Cyber
       Heroes hub. */
    try {
      switchDeviceOwner(window.localStorage, chosen.id);
    } catch {
      /* storage blocked: nothing saved here to hide */
    }
    window.location.href = "/schools/play";
  };

  const step = chosen ? "pictures" : lookup ? "names" : "doors";

  return (
    <div className="sl" data-step={step}>
      <div className="sl-ground" aria-hidden="true"><i className="c" /><i className="g" /><span className="grid" /></div>
      <header className="sl-top">
        <span className="sh-cap"><SchoolLockup /></span>
        <Link className="sl-back" href="/schools">{BACK_ARROW}<span>AlgorithmX for Schools</span></Link>
      </header>

      <main className="sl-main">
        {chosen ? (
          /* Step three: the pictures. */
          <PicturePassword
            pupilName={chosen.name}
            setup={chosen.needsSetup}
            busy={busy}
            error={authError}
            onDone={onPictures}
            onBack={() => { setChosen(null); setAuthError(null); }}
          />
        ) : lookup ? (
          /* Step two: find yourself in the list. Their own name is the only
             thing a child has to recognise, so the whole class is on screen:
             never a box that has to be scrolled to find a name in. */
          <section className="sl-room" aria-labelledby="sxa-pupil-h">
            <div className="sl-ask">
              <p className="k"><i className="live" aria-hidden="true" />{lookup.className}</p>
              <h1 id="sxa-pupil-h">Who are you?</h1>
              <p className="say">Tap your name.</p>
              <button type="button" className="sl-plain" onClick={() => { setLookup(null); setCode(""); }}>
                {BACK_ARROW} Different class
              </button>
            </div>
            <div className="sl-names" data-many={lookup.pupils.length > 12 ? "" : undefined}>
              {lookup.pupils.map((p) => (
                <button key={p.id} type="button" className="sl-name" onClick={() => { setChosen(p); setAuthError(null); }} style={{ "--c": discFor(p.id) } as CSSProperties}>
                  <span className="disc" aria-hidden="true">{initialsOf(p.name)}</span>
                  <span className="nm">{p.name}</span>
                  <span className="go">{NEXT}</span>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <>
            <div className="sl-head">
              <h1 id="r6-title">Sign in to <span className="acc">AlgorithmX</span></h1>
              <p>No child needs an email address or a password.</p>
            </div>
            <div className="sl-doors">
              {/* ── ADULTS ─────────────────────────────────────────────── */}
              <section className="sl-door staff" aria-labelledby="sxa-teacher-h">
                <div className="bd">
                  <p className="k">Teachers and leaders</p>
                  <h2 id="sxa-teacher-h">Sign in with your email</h2>
                  {/* One door, two destinations. /schools/overview sends a
                      teacher on to their own classes, so nobody has to know
                      which URL is theirs, and this copy has to be true of
                      both of them. */}
                  <p className="say">
                    Straight to your own classes, or your whole school or group if you hold the licence.
                  </p>
                  <div className="act">
                    <Link href="/login?callbackUrl=%2Fschools%2Foverview" className="sl-go teal">Sign in{GO}</Link>
                  </div>
                </div>
                <div className="sl-win" aria-hidden="true"><NetworkArt /></div>
              </section>

              {/* ── CHILDREN ───────────────────────────────────────────── */}
              <section className="sl-door kids" aria-labelledby="sxa-pupil-h">
                <div className="bd">
                  <p className="k">Children</p>
                  <h2 id="sxa-pupil-h">Type your class code</h2>
                  <p className="say">It is at the bottom of your login card.</p>
                  <form onSubmit={onPupilSubmit} noValidate className="act">
                    <label htmlFor="sxa-class-code" className="sl-label">Class code</label>
                    <input
                      id="sxa-class-code"
                      className="sl-code"
                      value={code}
                      onChange={(e) => {
                        setCode(e.target.value.toUpperCase());
                        if (msg) setMsg(null);
                      }}
                      placeholder="OAK-4"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      maxLength={13}
                      aria-describedby={msg ? "sxa-class-msg" : undefined}
                    />
                    <button type="submit" className="sl-go gold" disabled={busy} aria-busy={busy}>
                      {busy ? "Looking…" : "Find my class"}
                    </button>
                    {msg && (
                      <p id="sxa-class-msg" role={msg.kind === "warn" ? "alert" : "status"} className="sl-msg">
                        {msg.kind === "warn" ? WARN : INFO}<span>{msg.text}</span>
                      </p>
                    )}
                  </form>
                </div>
                <div className="sl-win" aria-hidden="true"><CodeKeysArt /></div>
              </section>
            </div>
            <p className="sl-tail">
              New to AlgorithmX? <Link href="/schools#enquiry">Ask about a free trial</Link>.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
