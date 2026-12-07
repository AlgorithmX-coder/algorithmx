"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TRIAL_LENGTHS, DEFAULT_TRIAL_DAYS, DEFAULT_TRIAL_PLACES } from "@/app/lib/trialTerms";
import { orgWordsFor } from "../orgWords";
import StagesPick from "../StagesPick";
import type { SchoolStage } from "@/app/lib/schoolStages";

/**
 * Two separate things, in two separate boxes.
 *
 * They used to be one form with a checkbox, and that hid the difference that
 * matters: a licence is a sale with a number of places somebody agreed to
 * buy, and a trial is a time-boxed look with an allowance to try with.
 * Worse, the checkbox silently posted a hardcoded 30 places, so a trial
 * school was emailed "30 places are ready" when nobody had chosen 30, or any
 * number at all. Both numbers are now on screen where they are set.
 *
 * Both boxes post to /api/admin/schools, which creates the Organisation,
 * the SchoolProfile and the first teacher's invite. The trial box then calls
 * /api/admin/trial to stamp the expiry.
 *
 * Each box starts with its type, school or other learning group, which is
 * posted as `kind` (the API has always accepted it). Since 2026-12-04 there
 * is one Schools tab for both, so the choice moved from the tab into the
 * form, and the words below the choice follow it.
 *
 * Each box also asks for the stages of education it teaches (owner,
 * 2026-12-07): Primary, Secondary, College and university, at least one.
 * They decide which courses it can put a class on, so none is ticked to
 * start with: staff choose, rather than accept a guess.
 */

type Made = { name: string; slug: string; link: string; emailed: boolean; trialDays?: number };

/** The invite link, with the one control staff actually want next to it. */
function MadeBox({ made }: { made: Made }) {
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState<string | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(made.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setFallback(made.link);
    }
  };
  return (
    <div className="ad-made">
      <b>
        {made.name} is set up
        {made.trialDays ? `, on a ${made.trialDays}-day trial` : ""}.
      </b>{" "}
      Invite link{made.emailed ? ", also emailed" : " (email not sent, copy it)"}:
      <code>{made.link}</code>
      <span>
        <button type="button" className="ad-btn" onClick={copy}>{copied ? "Copied" : "Copy link"}</button>
        <a className="ad-btn" href={`/admin/schools/${made.slug}`}>Open its page</a>
      </span>
      {fallback && <div className="ad-err">Copy this link: {fallback}</div>}
    </div>
  );
}

const BLANK = { name: "", country: "", city: "", sector: "", contactName: "", contactRole: "", contactPhone: "", teacherEmail: "" };

type Kind = OrgWords["kind"];
const KINDS: { kind: Kind; label: string }[] = [
  { kind: "SCHOOL", label: "School" },
  { kind: "ORGANISATION", label: "Other learning group" },
];

/** School or other learning group. Two choices, so a pair of radio
 *  buttons rather than a menu: both are visible at once. */
function KindPick({ id, kind, setKind }: { id: string; kind: Kind; setKind: (k: Kind) => void }) {
  return (
    <div className="ad-kind-pick">
      <span className="ad-kind-pick-label" id={`${id}-kind`}>Type</span>
      <div className="ad-pills" role="radiogroup" aria-labelledby={`${id}-kind`}>
        {KINDS.map((k) => (
          <button
            key={k.kind}
            type="button"
            role="radio"
            className="ad-pill"
            data-kind={k.kind}
            aria-checked={kind === k.kind}
            onClick={() => setKind(k.kind)}
          >
            {k.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Everything both boxes ask for. Only the places and the term differ. */
function SharedFields({ id, f, set, w, setKind }: { id: string; f: typeof BLANK; set: (k: keyof typeof BLANK, v: string) => void; w: OrgWords; setKind: (k: Kind) => void }) {
  return (
    <>
      <KindPick id={id} kind={w.kind} setKind={setKind} />
      <div className="ad-row">
        <label>{w.Noun} name <input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder={w.namePlaceholder} /></label>
        <label>Sector <input value={f.sector} onChange={(e) => set("sector", e.target.value)} placeholder={w.sectorPlaceholder} /></label>
      </div>
      <div className="ad-row">
        <label>City <input value={f.city} onChange={(e) => set("city", e.target.value)} placeholder="Manchester" /></label>
        <label>Country <input value={f.country} onChange={(e) => set("country", e.target.value)} placeholder="United Kingdom" /></label>
      </div>
      <div className="ad-row">
        <label>Contact name <input value={f.contactName} onChange={(e) => set("contactName", e.target.value)} placeholder={w.contactPlaceholder} /></label>
        <label>Contact role <input value={f.contactRole} onChange={(e) => set("contactRole", e.target.value)} placeholder={w.kind === "ORGANISATION" ? "Group leader" : "Head of Computing"} /></label>
      </div>
      <label>Contact number <input type="tel" value={f.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} placeholder="0161 496 0000" /></label>
      <label>{w.firstPerson}&rsquo;s email <input type="email" value={f.teacherEmail} onChange={(e) => set("teacherEmail", e.target.value)} placeholder={w.emailHint} /></label>
    </>
  );
}

/** The words for one kind. Schools and other learning groups run on the
 *  same machinery, so only the vocabulary and the examples change. */
export interface OrgWords {
  kind: "SCHOOL" | "ORGANISATION";
  /** "School" / "Group", for headings. */
  Noun: string;
  /** "school" / "group", mid-sentence. */
  noun: string;
  namePlaceholder: string;
  sectorPlaceholder: string;
  contactPlaceholder: string;
  emailHint: string;
  /** What the first person invited is called. */
  firstPerson: string;
  /** "a" / "an", so a sentence built around `noun` never reads
   *  "a organisation". */
  article: "a" | "an";
}

export default function AdminSchoolsPanel() {
  const router = useRouter();

  /* A licence: a school that has bought a number of places. */
  const [lKind, setLKind] = useState<Kind>("SCHOOL");
  const wl = orgWordsFor(lKind);
  const [lf, setLf] = useState({ ...BLANK });
  const [places, setPlaces] = useState("50");
  const [lStages, setLStages] = useState<SchoolStage[]>([]);
  const [lBusy, setLBusy] = useState(false);
  const [lMade, setLMade] = useState<Made | null>(null);
  const [lErr, setLErr] = useState<string | null>(null);

  /* A trial: a look at the product, for a set number of days. */
  const [tKind, setTKind] = useState<Kind>("SCHOOL");
  const wt = orgWordsFor(tKind);
  const [tf, setTf] = useState({ ...BLANK });
  const [trialDays, setTrialDays] = useState(String(DEFAULT_TRIAL_DAYS));
  const [trialPlaces, setTrialPlaces] = useState(String(DEFAULT_TRIAL_PLACES));
  const [tStages, setTStages] = useState<SchoolStage[]>([]);
  const [tBusy, setTBusy] = useState(false);
  const [tMade, setTMade] = useState<Made | null>(null);
  const [tErr, setTErr] = useState<string | null>(null);

  async function post(body: Record<string, unknown>): Promise<Made> {
    const res = await fetch("/api/admin/schools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) throw new Error((j.error as string) ?? "Something went wrong.");
    return { name: j.name as string, slug: j.slug as string, link: j.link as string, emailed: !!j.emailed };
  }

  async function createLicence() {
    setLBusy(true); setLErr(null); setLMade(null);
    try {
      setLMade(await post({ ...lf, kind: lKind, stages: lStages, seatsPurchased: Number(places) }));
      setLf({ ...BLANK }); setPlaces("50"); setLStages([]);
      router.refresh();
    } catch (e) {
      setLErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally { setLBusy(false); }
  }

  async function createTrial() {
    setTBusy(true); setTErr(null); setTMade(null);
    try {
      const days = Number(trialDays);
      /* trialDays rides along so the invite email leads with the trial
         rather than announcing places nobody agreed to buy. */
      const made = await post({ ...tf, kind: tKind, stages: tStages, seatsPurchased: Number(trialPlaces), trialDays: days });
      const tRes = await fetch("/api/admin/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: made.slug, days }),
      });
      if (!tRes.ok) {
        setTErr(`The ${wt.noun} was created but the trial expiry did not save. Set it from its own page.`);
      }
      setTMade({ ...made, trialDays: tRes.ok ? days : undefined });
      setTf({ ...BLANK }); setTrialDays(String(DEFAULT_TRIAL_DAYS)); setTrialPlaces(String(DEFAULT_TRIAL_PLACES)); setTStages([]);
      router.refresh();
    } catch (e) {
      setTErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally { setTBusy(false); }
  }

  const ready = (f: typeof BLANK) => f.name.trim() !== "" && f.teacherEmail.trim() !== "";

  /* One card, two tabs. Both forms used to sit open underneath each other,
     which made a long scroll of near-identical fields and left it easy to
     fill in the wrong one. The panel that is not chosen is hidden rather
     than unmounted, so anything half-typed in it is still there on the way
     back, and so a created school's invite link is not thrown away by a
     stray click on the other tab. */
  const [tab, setTab] = useState<"licence" | "trial">("licence");
  /** "A" / "An", for the start of a sentence. */
  const A = wl.article === "an" ? "An" : "A";
  const TABS = [
    { id: "licence" as const, label: "Onboard on a licence" },
    { id: "trial" as const, label: "Grant a free trial" },
  ];

  /* Left/right (and Home/End) move between tabs, which is what a tablist
     is expected to do once it takes the arrow keys away from the page. */
  function onTabKey(e: React.KeyboardEvent<HTMLButtonElement>) {
    const i = TABS.findIndex((t) => t.id === tab);
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    else return;
    e.preventDefault();
    setTab(TABS[next].id);
    document.getElementById(`ad-tab-${TABS[next].id}`)?.focus();
  }

  return (
    <div className="ad-card ad-form ad-tabbed">
      <div className="ad-tabs" role="tablist" aria-label="Add a school or learning group">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`ad-tab-${t.id}`}
            className="ad-tab"
            aria-selected={tab === t.id}
            aria-controls={`ad-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            onKeyDown={onTabKey}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id="ad-panel-licence"
        aria-labelledby="ad-tab-licence"
        hidden={tab !== "licence"}
        className="ad-form-split"
      >
        <div className="ad-form-intro">
          <h2 className="ad-h2">New {wl.noun}, on a licence</h2>
          <p className="ad-note">
            {A} {wl.noun} that has agreed to buy. Set the pupil places they bought. The {wl.firstPerson.toLowerCase()} gets an invite by email, and the link shows here too.
          </p>
        </div>
        <div className="ad-form-fields">
          <SharedFields id="ad-licence" f={lf} set={(k, v) => setLf({ ...lf, [k]: v })} w={wl} setKind={setLKind} />
          <StagesPick id="ad-licence" value={lStages} onChange={setLStages} />
          <label>Pupil places <input type="number" min={1} value={places} onChange={(e) => setPlaces(e.target.value)} /></label>
          <button
            type="button"
            className="ad-btn ad-btn-pri"
            onClick={createLicence}
            disabled={lBusy || !ready(lf) || lStages.length === 0 || Number(places) < 1}
          >
            {lBusy ? "Creating…" : `Create ${wl.noun} and invite`}
          </button>
          {lMade && <MadeBox made={lMade} />}
          {lErr && <div className="ad-err">{lErr}</div>}
        </div>
      </div>

      <div
        role="tabpanel"
        id="ad-panel-trial"
        aria-labelledby="ad-tab-trial"
        hidden={tab !== "trial"}
        className="ad-form-split"
      >
        <div className="ad-form-intro">
          <h2 className="ad-h2">Grant a free trial</h2>
          <p className="ad-note">
            A look at the product for a set number of days, with places to try with. Nothing has been
            bought, and the invite email says so. A personal address is fine here. When the days run
            out the {wt.noun} is locked out until you set a licence up on its own page.
          </p>
        </div>
        <div className="ad-form-fields">
          <SharedFields id="ad-trial" f={tf} set={(k, v) => setTf({ ...tf, [k]: v })} w={wt} setKind={setTKind} />
          <StagesPick id="ad-trial" value={tStages} onChange={setTStages} />
          <div className="ad-row">
            <label>
              Trial length
              <select value={trialDays} onChange={(e) => setTrialDays(e.target.value)}>
                {TRIAL_LENGTHS.map((d) => (
                  <option key={d} value={String(d)}>{d === 1 ? "1 day" : `${d} days`}</option>
                ))}
              </select>
            </label>
            <label>
              Pupil places to try with
              <input type="number" min={1} value={trialPlaces} onChange={(e) => setTrialPlaces(e.target.value)} />
            </label>
          </div>
          <button
            type="button"
            className="ad-btn ad-btn-pri"
            onClick={createTrial}
            disabled={tBusy || !ready(tf) || tStages.length === 0 || Number(trialPlaces) < 1}
          >
            {tBusy ? "Creating…" : "Grant trial and send invite"}
          </button>
          {tMade && <MadeBox made={tMade} />}
          {tErr && <div className="ad-err">{tErr}</div>}
        </div>
      </div>
    </div>
  );
}
