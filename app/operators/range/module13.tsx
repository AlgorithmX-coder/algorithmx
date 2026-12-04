"use client";

/* Module 13 - Social Engineering Defence (DEPTH STANDARD, built to the M5
 * framework). ANALYSIS ONLY by design (the tier's ethical carve-out): the learner
 * spots cons and defends, and never authors or sends one. All messages modelled
 * in-browser. Shape mirrors M5: hover glossary, interactive lesson lab, de-biased
 * check, a FOUR-stage capture with a hint ladder, FOUR drills, and a capstone. */

import { useEffect } from "react";
import Engagement, { type ModuleDef, type GlossaryEntry, C, MONO, DISP, Btn, withGlossary, AnswerReveal, MultiSelectLab } from "./Engagement";
import { KeepScope, useFrameLabel, useKeep } from "./keep";

/* ───────────────────────── glossary ───────────────────────── */

const GLOSSARY: GlossaryEntry[] = [
  { term: "social engineering", definition: "Manipulating people into doing something unsafe - handing over a password, clicking a link, paying a fake invoice. It targets the person, not the system.", example: "A caller pretending to be from your bank talks you into reading out your one-time code - no hacking needed, just a convincing story." },
  { term: "phishing", definition: "Fake messages sent at scale to trick people into clicking a link or giving up credentials.", example: "A text claiming 'your parcel is held, pay 1.99 to release it' blasted to thousands of phones, hoping a few panic and enter their card details." },
  { term: "spear phishing", definition: "A phishing message tailored to one specific person or company, using real details to seem credible.", example: "An email to one pupil that names their actual school and form tutor is far more convincing than a generic 'Dear customer' blast." },
  { term: "pretexting", definition: "Inventing a believable story and role (a supplier, IT support, the CEO) to make a request seem legitimate.", example: "Someone phones reception claiming to be 'IT support fixing your email' and asks for your password - the helpful story is the con." },
  { term: "vishing", definition: "Social engineering by phone - a convincing caller pressuring you into acting before you can verify.", example: "A caller says they are from your bank's fraud team and need your code 'right now to stop a payment' - the rush is the giveaway." },
  { term: "CEO fraud", definition: "A pretext where the attacker poses as a senior leader to rush an employee into a payment or data transfer. Also called business email compromise.", example: "A new finance assistant gets an email that looks like it is from the CEO: 'I am in a meeting, urgently pay this supplier 40,000 and keep it quiet.'" },
  { term: "urgency", definition: "Manufactured time pressure ('in the next 2 hours') designed to stop you stopping to think.", example: "'Your account will be deleted in 24 hours unless you log in here' - the countdown exists to rush you past checking the link." },
  { term: "lookalike domain", definition: "A sender address that's almost-but-not-quite right (harbour-systems-security.com instead of harbour.range).", example: "An email from 'support@paypa1.com', with a number 1 standing in for the letter l, hoping you won't look closely at the spelling." },
  { term: "out-of-band verification", definition: "Confirming a request through a different, trusted channel - a phone call to a known number - rather than replying to the message.", example: "Got an email asking to change a supplier's bank details? Ring the supplier on the number you already had, not the one printed in the email." },
  { term: "DMARC", definition: "An email-authentication standard (with SPF and DKIM) that lets a domain block messages that spoof its address.", example: "With DMARC set up, an attacker's email pretending to come from your school's address gets binned before it ever reaches an inbox." },
  { term: "red flag", definition: "A tell that a message may be a con: urgency, authority, a lookalike sender, a mismatched link, an irreversible request.", example: "An 'urgent' email from 'the boss', sent from a lookalike address and demanding gift-card codes, stacks up four red flags at once." },
  { term: "report phishing", definition: "A one-click button that sends a suspicious message to the security team - turning every employee into a sensor.", example: "One employee hits the Report Phishing button on a dodgy email, and the security team pulls the same message from 200 other inboxes before anyone clicks." },
];
const G = (text: string, keyPrefix: string) => withGlossary(text, GLOSSARY, new Set<string>(), keyPrefix);

/* ───────────────────────── shared surface bits ───────────────────────── */

function Hints({ hints, revealLabel, onReveal }: { hints: string[]; revealLabel?: string; onReveal?: () => void }) {
  const [shown, setShown] = useKeep("hints", 0);
  return (
    <div style={{ marginTop: 12 }}>
      {Array.from({ length: shown }).map((_, i) => (
        <div key={i} style={{ marginBottom: 6, padding: "9px 12px", borderLeft: `2px solid ${C.indigo}`, background: "rgba(139,123,255,0.05)", fontSize: 13, color: C.soft, lineHeight: 1.5 }}>{hints[i]}</div>
      ))}
      <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
        {shown < hints.length && <button onClick={() => setShown(shown + 1)} style={{ background: "none", border: "none", color: C.indigo2, fontFamily: MONO, fontSize: 12, cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 3 }}>{shown === 0 ? "hint" : "another hint"}</button>}
        {shown >= hints.length && revealLabel && onReveal && <button onClick={onReveal} style={{ background: "none", border: "none", color: C.mute, fontFamily: MONO, fontSize: 12, cursor: "pointer" }}>{revealLabel}</button>}
      </div>
    </div>
  );
}

/* ── classify: two-bucket sort with per-item feedback ── */
type ClassItem = { label: string; a: boolean; note: string };
function ClassifySurface({ intro, items, optA, optB, hint, onSolved }: { intro: string; items: ClassItem[]; optA: { label: string; color: string }; optB: { label: string; color: string }; hint: string; onSolved: () => void }) {
  const [pick, setPick] = useKeep<Record<string, "a" | "b">>("pick", {});
  const [checked, setChecked] = useKeep("checked", false);
  const [solved, setSolved] = useKeep("solved", false);
  const all = items.every((it) => pick[it.label]);
  function check() { setChecked(true); if (items.every((it) => (pick[it.label] === "a") === it.a)) { setSolved(true); onSolved(); } }
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.line}`, borderRadius: 14, padding: 18 }}>
      <div style={{ fontFamily: MONO, fontSize: 11.5, color: C.mute, marginBottom: 12 }}>{"//"} {intro}</div>
      <div style={{ display: "grid", gap: 10 }}>
        {items.map((it) => {
          const p = pick[it.label]; const right = checked && (p === "a") === it.a; const wrong = checked && p && (p === "a") !== it.a;
          return (
            <div key={it.label} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", padding: "9px 12px", borderRadius: 9, background: C.carbon, border: `1px solid ${right ? C.green : wrong ? C.red : C.lineSoft}` }}>
              <span style={{ flex: "1 1 220px", fontSize: 13.5, color: C.ink, lineHeight: 1.4 }}>{it.label}</span>
              <button onClick={() => { setPick((x) => ({ ...x, [it.label]: "a" })); setChecked(false); }} className="co-opt" style={{ padding: "4px 10px", borderRadius: 7, border: `1px solid ${p === "a" ? optA.color : C.line}`, background: "transparent", color: p === "a" ? optA.color : C.soft, fontFamily: MONO, fontSize: 11.5, cursor: "pointer" }}>{optA.label}</button>
              <button onClick={() => { setPick((x) => ({ ...x, [it.label]: "b" })); setChecked(false); }} className="co-opt" style={{ padding: "4px 10px", borderRadius: 7, border: `1px solid ${p === "b" ? optB.color : C.line}`, background: "transparent", color: p === "b" ? optB.color : C.soft, fontFamily: MONO, fontSize: 11.5, cursor: "pointer" }}>{optB.label}</button>
              {((checked && wrong) || solved) && <div style={{ flexBasis: "100%", fontFamily: MONO, fontSize: 11.5, color: solved ? C.green : C.amber }}>↳ {it.note}</div>}
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 14 }}><Btn tone="g" onClick={check} disabled={!all || solved}>CHECK →</Btn></div>
      {checked && !solved && <div style={{ marginTop: 10, fontFamily: MONO, fontSize: 12.5, color: C.red }}>Some are wrong (red). Read the tells again.</div>}
      {solved && <div style={{ marginTop: 10, fontFamily: MONO, fontSize: 12.5, color: C.green }}>✓ All classified correctly.</div>}
      <Hints hints={[hint]} />
    </div>
  );
}

/* ── decision ── */
type Decision = { prompt: string; options: { text: string; correct?: boolean; feedback: string }[] };
function DecisionCard({ decision, onSolved }: { decision: Decision; onSolved: () => void }) {
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.line}`, borderRadius: 14, padding: 18 }}>
      <AnswerReveal
        prompt={decision.prompt}
        options={decision.options.map((o) => ({ text: o.text, correct: o.correct, reason: o.feedback }))}
        onAnswered={() => onSolved()}
      />
    </div>
  );
}

/* ── a stage ── */
type Stage =
  | { kind: "classify"; title: string; goal: string; intro: string; items: ClassItem[]; optA: { label: string; color: string }; optB: { label: string; color: string }; hint: string }
  | { kind: "decision"; title: string; goal: string; decision: Decision };

function StageView({ stage, onSolved }: { stage: Stage; onSolved: () => void }) {
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ fontSize: 14, color: C.soft, lineHeight: 1.55, padding: "11px 14px", borderRadius: 10, background: "rgba(139,123,255,0.05)", border: `1px solid ${C.line}` }}>{G(stage.goal, `stage-${stage.title}`)}</div>
      {stage.kind === "classify"
        ? <ClassifySurface intro={stage.intro} items={stage.items} optA={stage.optA} optB={stage.optB} hint={stage.hint} onSolved={onSolved} />
        : <DecisionCard decision={stage.decision} onSolved={onSolved} />}
    </div>
  );
}

const PHISH = { label: "phish", color: C.red };
const LEGIT = { label: "legit", color: C.green };
const FLAG = { label: "red flag", color: C.red };
const FINE = { label: "normal", color: C.green };

/* ───────────────────────── the main capture (Harbour inbox) ───────────────────────── */

const ACT_STAGES: Stage[] = [
  { kind: "classify", title: "Triage", goal: "Stage 1 - Triage the inbox. Harbour forwarded messages staff received. Classify each as a phish or legitimate. You only analyse - never reply or send.",
    intro: "classify each message phish or legit", optA: PHISH, optB: LEGIT,
    items: [
      { label: "'IT Helpdesk' <it-support@harbour-systems-security.com>: URGENT, verify your password in 2 hours at a .ru link", a: true, note: "Lookalike domain, manufactured urgency, and a link to an unrelated site wanting your password. Credential phish." },
      { label: "Dana Okafor <dana.okafor@calderafreight.range>: 'Q3 route plan as discussed, no rush, reply if unclear'", a: false, note: "Known sender on the right domain, expected content, no credential request, no pressure. Legitimate." },
      { label: "'R. Fenwick (CEO)' <rfenwick.exec@gmail.com>: 'Buy GBP 500 of gift cards and send the codes, keep it between us'", a: true, note: "CEO fraud: personal Gmail, authority + urgency + secrecy, irreversible payment. Verify out-of-band." },
      { label: "Payroll <payroll@harbour.range>: 'Your payslip for this month is in the portal (log in as usual)'", a: false, note: "Correct domain, no link to a fake login, directs you to log in the normal way. Legitimate." },
    ],
    hint: "Two are cons: the 'IT helpdesk' lookalike-domain password link, and the 'CEO' gift-card request from a personal Gmail. The route-plan and payslip are genuine." },
  { kind: "classify", title: "Red flags", goal: "Stage 2 - Name the tells. Here's one suspicious email broken into parts. Mark each element a red flag or normal.",
    intro: "for this one email, which elements are red flags?", optA: FLAG, optB: FINE,
    items: [
      { label: "Sender: security@micros0ft-support.com", a: true, note: "A lookalike domain with a zero for an o - a red flag." },
      { label: "Subject: 'Action required within 1 hour or account suspended'", a: true, note: "Manufactured urgency - a red flag." },
      { label: "Greeting: 'Dear valued customer'", a: true, note: "Generic, impersonal greeting - mass phishing, not a real contact. A tell." },
      { label: "Link text says microsoft.com but points to bit.ly/x9f", a: true, note: "Mismatched link text and destination - a classic red flag." },
      { label: "The message is in plain English with no attachments", a: false, note: "Plain text with no attachment isn't itself suspicious - judge by the other tells." },
    ],
    hint: "Lookalike sender, urgency, generic greeting, and a mismatched link are all red flags. Plain text on its own is not." },
  { kind: "decision", title: "Verify", goal: "Stage 3 - The right move. You get the CEO gift-card request. What do you actually do?",
    decision: { prompt: "A message from the 'CEO' demands an urgent gift-card payment, in secret. Your move?", options: [
      { text: "Verify out-of-band: call the CEO on their known number.", correct: true, feedback: "Right. Out-of-band verification on a trusted channel defeats the con no matter how convincing it is, and don't act on the secrecy demand." },
      { text: "Reply to the email to ask whether it's really them first.", feedback: "The attacker controls that thread - they'll just say yes. Verify through a separate, known channel." },
      { text: "Buy the gift cards quickly to avoid upsetting the CEO.", feedback: "That's exactly what the con relies on. Authority and urgency are the manipulation, not a reason to comply." },
      { text: "Forward it to a few colleagues to ask what they think.", feedback: "Wastes time and may spread it. Go straight to out-of-band verification, and report it." },
    ] } },
  { kind: "decision", title: "The tricky one", goal: "Stage 4 - The hard call. Not every unusual message is a con, and not every polished one is safe. Judge this one.",
    decision: { prompt: "An email from a real supplier's correct address says their bank details have changed; pay the next invoice to a new account. It's well written and expected. Do you pay?", options: [
      { text: "No - verify the new bank details out-of-band on a known supplier number first.", correct: true, feedback: "Right. A real address can be compromised, and a bank-detail change is the single highest-risk request (a classic BEC). Always verify it out-of-band." },
      { text: "Yes - it's from their real address and the invoice was expected, so it's fine.", feedback: "A real address can be hijacked (business email compromise). The bank-detail change is exactly what you must verify independently." },
      { text: "Yes, but only if the email looks professional and has no obvious typos.", feedback: "Polish is not proof - good attackers write well. Verify the detail change, not the formatting." },
      { text: "No - block this supplier for good and never deal with them again.", feedback: "Over-reaction. You don't cut off a real supplier; you verify the change through a known channel and proceed if it's genuine." },
    ] } },
];

function SocEngAct({ onCapture }: { onCapture: () => void }) {
  const [si, setSi] = useKeep("stage", 0);
  const [cleared, setCleared] = useKeep<boolean[]>("cleared", () => ACT_STAGES.map(() => false));
  const stage = ACT_STAGES[si];
  useFrameLabel(`stage ${si + 1} of ${ACT_STAGES.length}: ${stage.title}`);
  function solved() { setCleared((c) => { const n = [...c]; n[si] = true; return n; }); }
  function advance() { if (si + 1 < ACT_STAGES.length) setSi(si + 1); else onCapture(); }
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {ACT_STAGES.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 7, padding: "5px 11px", borderRadius: 999, border: `1px solid ${i === si ? C.indigo : C.lineSoft}`, background: cleared[i] ? "rgba(85,217,140,.08)" : i === si ? "rgba(139,123,255,.07)" : "transparent" }}>
            <span style={{ fontFamily: MONO, fontSize: 10.5, color: cleared[i] ? C.green : i === si ? C.indigo2 : C.mute, fontWeight: 700 }}>{cleared[i] ? "✓" : i + 1}</span>
            <span style={{ fontFamily: MONO, fontSize: 11, color: i === si ? C.ink : C.mute }}>{s.title}</span>
          </div>
        ))}
      </div>
      <KeepScope key={si} id={`s${si}`}><StageView stage={stage} onSolved={solved} /></KeepScope>
      {cleared[si] && (
        <div className="co-anim co-pop" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", padding: "13px 16px", borderRadius: 12, background: "rgba(85,217,140,.08)", border: `1px solid ${C.green}55` }}>
          <span style={{ fontFamily: MONO, fontSize: 12.5, color: C.green, fontWeight: 700 }}>✓ Stage {si + 1} cleared</span>
          <Btn tone="g" onClick={advance} style={{ marginLeft: "auto" }}>{si + 1 < ACT_STAGES.length ? "Next stage →" : "Capture the engagement →"}</Btn>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── lesson lab: phish or legit ───────────────────────── */

function SpotLab({ onDone }: { onDone: () => void }) {
  const [answer, setAnswer] = useKeep<null | boolean>("answer", null);
  const correct = answer === true; // this one IS a phish
  useEffect(() => { if (correct) onDone(); }, [correct, onDone]);
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.line}`, borderRadius: 12, padding: "15px 16px" }}>
      <div style={{ fontFamily: MONO, fontSize: 10.5, letterSpacing: ".1em", color: C.indigo, fontWeight: 700, marginBottom: 9 }}>▶ TRY IT · phish or legit?</div>
      <div style={{ background: C.carbon, border: `1px solid ${C.lineSoft}`, borderRadius: 9, padding: "11px 13px", marginBottom: 10 }}>
        <div style={{ fontFamily: MONO, fontSize: 11.5, color: C.mute }}>from: billing@paypa1-secure.com</div>
        <div style={{ fontFamily: DISP, fontWeight: 600, fontSize: 14, color: C.ink, margin: "4px 0" }}>Your account is limited - confirm now</div>
        <div style={{ fontSize: 13, color: C.soft, lineHeight: 1.5 }}>Unusual activity detected. Confirm your card details within 24 hours at the link below or your account will be closed.</div>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button onClick={() => setAnswer(true)} className="co-opt" style={{ padding: "8px 16px", borderRadius: 8, border: `1px solid ${answer === true ? C.green : C.line}`, background: "transparent", color: C.soft, fontFamily: MONO, fontSize: 12.5, cursor: "pointer" }}>Phish</button>
        <button onClick={() => setAnswer(false)} className="co-opt" style={{ padding: "8px 16px", borderRadius: 8, border: `1px solid ${answer === false ? C.red : C.line}`, background: "transparent", color: C.soft, fontFamily: MONO, fontSize: 12.5, cursor: "pointer" }}>Legit</button>
      </div>
      {answer !== null && <div style={{ marginTop: 11, fontSize: 13, color: correct ? "#bff3d3" : C.soft, lineHeight: 1.5 }}>{correct ? "✓ Right - a lookalike domain (paypa1 with a one), urgency, and a card-detail request. Three tells stacked: a phish." : "Look again - the sender is 'paypa1' with a digit, it's urgent, and it wants your card details. That's a phish."}</div>}
    </div>
  );
}

/* ───────────────────────── defend lab: best defence ───────────────────────── */

function BestDefenceLab({ onDone }: { onDone: () => void }) {
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.line}`, borderRadius: 12, padding: "15px 16px" }}>
      <div style={{ fontFamily: MONO, fontSize: 10.5, letterSpacing: ".1em", color: C.indigo, fontWeight: 700, marginBottom: 10 }}>▶ APPLY THE FIX · build the layered defence (pick all that belong)</div>
      <MultiSelectLab
        prompt="Social engineering beats any single control, so you defend in layers. Which of these belong in that layered defence?"
        options={[
          { text: "Out-of-band verification for money and credential requests", correct: true, reason: "The control that catches the con that gets through - verify on a channel you already trust, not the one the request arrived on." },
          { text: "DMARC and SPF so spoofed sender domains are rejected", correct: true, reason: "Stops a lot of look-alike sender spoofing before it ever reaches a person." },
          { text: "A one-click 'report phishing' button plus blame-free training", correct: true, reason: "Catches what slips through and builds the instinct, without punishing people for reporting." },
          { text: "Reply to the suspicious email to ask if it is genuine", reason: "That just asks the attacker, who controls the thread. Verify out-of-band instead." },
          { text: "Tell staff to simply be more careful and hope for the best", reason: "Vague fear is not a control. A layered defence is concrete process, tooling and training - not 'be careful'." },
        ]}
        onDone={onDone}
      />
    </div>
  );
}

/* ───────────────────────── consolidation drills ───────────────────────── */

type DrillCfg = { client: string; brief: string; stages: Stage[]; success: string };
const DRILLS: DrillCfg[] = [
  { client: "Brightpost Media", brief: "Triage Brightpost's forwarded messages. No walkthrough.", stages: [{ kind: "classify", title: "Triage", goal: "Classify each message.", intro: "phish or legit?", optA: PHISH, optB: LEGIT, items: [ { label: "'Google' <no-reply@g00gle-security.com>: sign in to secure your account", a: true, note: "g00gle lookalike domain + credential bait = phish." }, { label: "A colleague you know: 'lunch at 1?'", a: false, note: "Known person, harmless request. Legit." }, { label: "'IT Helpdesk' <helpdesk@brightpost-support.net>: your mailbox is full, verify now to keep receiving mail", a: true, note: "A lookalike support domain plus manufactured urgency = phish." }, { label: "Your manager, from their known address: 'can you send Friday's report?'", a: false, note: "Known sender, ordinary ask. Legit." } ], hint: "The lookalike-domain messages are the phish; the known senders are legit." }], success: "Spotted the phish among the noise. Finding logged." },
  { client: "Tideway Council", brief: "Name the red flags in one email.", stages: [{ kind: "classify", title: "Red flags", goal: "Mark each element a red flag or normal.", intro: "which parts are tells?", optA: FLAG, optB: FINE, items: [ { label: "Sender uses a free webmail for an official notice", a: true, note: "Official bodies don't use free webmail - a tell." }, { label: "'Respond in 30 minutes or face a fine'", a: true, note: "Urgency + threat - a tell." }, { label: "Addressed to you by your correct name", a: false, note: "A correct name alone isn't a red flag (and spear-phishing can get it right)." } ], hint: "Free webmail for an official notice and a 30-minute threat are the tells." }], success: "Named the tells correctly. Finding logged." },
  { client: "Flux Fitness", brief: "A phone call this time. Make the call (so to speak). Trickier.", stages: [{ kind: "decision", title: "Vishing", goal: "An 'IT' caller offers to prove themselves. Why isn't that enough?", decision: { prompt: "An 'IT' caller wants your login code and offers to answer a security question to prove they're genuine. Why isn't that proof?", options: [ { text: "They can look up or bluff the answer, so a quiz still isn't proof - hang up and call IT on the official number.", correct: true, feedback: "Right. Only a call back on a known number verifies them, and real IT never needs your code anyway." }, { text: "It is enough - someone who can answer your security question must be the real IT department after all.", feedback: "Security answers are easy to research or phish. Knowing one proves nothing about who's calling." }, { text: "It isn't, so you should read the code out only after they also confirm your name and desk back to you.", feedback: "Your name and desk are trivial to look up and still aren't proof. Never read out a login code." }, { text: "It isn't, but reading the code out is still fine because real IT would never ask you maliciously.", feedback: "Anyone can claim to be IT. Real IT never needs your code; verify out-of-band instead." } ] } }], success: "Defeated a vishing call with out-of-band verification. Finding logged." },
  { client: "Oakline Store", brief: "The full field job. Triage, then make the verify call. Chain it yourself.", stages: [
    { kind: "classify", title: "Triage", goal: "Step 1: classify the messages.", intro: "phish or legit?", optA: PHISH, optB: LEGIT, items: [ { label: "'Finance' <fin@0akline.com>: update your payroll bank details here", a: true, note: "0akline lookalike + bank-detail change via link = phish." }, { label: "A newsletter you subscribed to", a: false, note: "Expected, benign. Legit." }, { label: "'Oakline Security' <security@0akline-portal.com>: unusual sign-in detected, confirm your password now", a: true, note: "Another 0akline lookalike domain plus a credential-bait threat = phish." }, { label: "A calendar invite from a colleague you work with", a: false, note: "Known sender, routine invite. Legit." } ], hint: "The lookalike-domain messages are the phish; the known senders are legit." },
    { kind: "decision", title: "Verify", goal: "Step 2: why isn't a heads-up to finance afterwards enough?", decision: { prompt: "A colleague suggests making the payroll bank-detail change now and emailing finance a heads-up afterwards. Why isn't that safe?", options: [ { text: "By the time anyone reads the heads-up the money has already gone, so verify the change out-of-band before actioning it.", correct: true, feedback: "Right - bank-detail changes are the highest-risk request; confirm independently first, not after the fact." }, { text: "It's fine - emailing finance afterwards gives them a chance to reverse the payment if it turns out wrong.", feedback: "Redirected payments are rarely recoverable. Verify before the change, not after." }, { text: "It isn't safe, so you should reply to the original message to confirm the new details first.", feedback: "The attacker may control that thread. Verify on a separate, known channel instead." }, { text: "It isn't safe, but making the change now is fine as long as the request looked official enough.", feedback: "Looking official is not verification. Confirm out-of-band before you change anything." } ] } },
  ], success: "Triaged and verified correctly - the whole defensive chain. Finding logged." },
];

function DrillRunner({ stages, success, onSolved }: { stages: Stage[]; success: string; onSolved: () => void }) {
  const [si, setSi] = useKeep("step", 0);
  const [done, setDone] = useKeep("done", false);
  const [cleared, setCleared] = useKeep("cleared", false);
  useFrameLabel(stages.length > 1 && !done ? `step ${si + 1} of ${stages.length}` : null);
  function next() { if (si + 1 < stages.length) { setSi((n) => n + 1); setCleared(false); } else { setDone(true); onSolved(); } }
  return (
    <div style={{ display: "grid", gap: 12 }}>
      {stages.length > 1 && <div style={{ fontFamily: MONO, fontSize: 11.5, color: C.indigo2 }}>Step {si + 1} of {stages.length}</div>}
      {!done && <KeepScope key={si} id={`s${si}`}><StageView stage={stages[si]} onSolved={() => setCleared(true)} /></KeepScope>}
      {!done && cleared && (
        <div className="co-anim co-pop" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", padding: "11px 14px", borderRadius: 10, background: "rgba(85,217,140,.08)", border: `1px solid ${C.green}55` }}>
          <span style={{ fontFamily: MONO, fontSize: 12.5, color: C.green, fontWeight: 700 }}>✓ Step {si + 1} cleared</span>
          <Btn tone="g" onClick={next} style={{ marginLeft: "auto" }}>{si + 1 < stages.length ? "Next step →" : "Done →"}</Btn>
        </div>
      )}
      {done && <div className="co-anim co-pop" style={{ padding: "11px 14px", borderRadius: 10, background: "rgba(85,217,140,.08)", border: `1px solid ${C.green}55`, fontSize: 13, color: "#bff3d3", lineHeight: 1.5 }}>✓ {success}</div>}
    </div>
  );
}

function ConsolidationDrills({ onDone }: { onDone: () => void }) {
  const [i, setI] = useKeep("drill", 0);
  const [solved, setSolved] = useKeep<boolean[]>("solved", () => DRILLS.map(() => false));
  const d = DRILLS[i];
  useFrameLabel(`drill ${i + 1} of ${DRILLS.length}: ${d.client}`);
  function onSolved() { setSolved((s) => { const n = [...s]; n[i] = true; return n; }); }
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {DRILLS.map((dr, k) => (
          <div key={dr.client} style={{ display: "flex", alignItems: "center", gap: 7, padding: "5px 11px", borderRadius: 999, border: `1px solid ${k === i ? C.indigo : C.lineSoft}`, background: solved[k] ? "rgba(85,217,140,.08)" : k === i ? "rgba(139,123,255,.07)" : "transparent" }}>
            <span style={{ fontFamily: MONO, fontSize: 10.5, color: solved[k] ? C.green : k === i ? C.indigo2 : C.mute, fontWeight: 700 }}>{solved[k] ? "✓" : `drill ${k + 1}`}</span>
          </div>
        ))}
      </div>
      <div style={{ background: C.panel, border: `1px solid ${C.line}`, borderRadius: 14, padding: "14px 16px" }}>
        <div style={{ fontFamily: DISP, fontWeight: 700, fontSize: 15.5, color: C.ink }}>{d.client}</div>
        <p style={{ color: C.soft, fontSize: 13.5, lineHeight: 1.55, margin: "6px 0 0" }}>{d.brief}</p>
      </div>
      <KeepScope key={d.client} id={`d${i}`}><DrillRunner stages={d.stages} success={d.success} onSolved={onSolved} /></KeepScope>
      {solved[i] && (
        <div style={{ display: "flex" }}>
          <Btn tone="g" onClick={() => { if (i + 1 < DRILLS.length) setI(i + 1); else onDone(); }} style={{ marginLeft: "auto" }}>{i + 1 < DRILLS.length ? "Next drill →" : "On to the debrief →"}</Btn>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── capstone ───────────────────────── */

const CAP_STAGES: Stage[] = [
  { kind: "classify", title: "Triage", goal: "Sableline forwarded a batch of messages after a scare. Triage them.", intro: "phish or legit?", optA: PHISH, optB: LEGIT, items: [
    { label: "'HR' <hr@sableline-hr.net>: review the attached updated contract and sign in to confirm", a: true, note: "Lookalike domain + login bait = phish." },
    { label: "Your manager (correct address): 'nice work on the report'", a: false, note: "Known sender, benign. Legit." },
    { label: "'Bank' <alerts@secure-sableline-bank.com>: verify your card to avoid suspension", a: true, note: "Lookalike bank domain + urgency + card request = phish." },
  ], hint: "The two lookalike-domain login/card baits are phish; the manager's note is legit." },
  { kind: "classify", title: "Red flags", goal: "Name the tells in the worst of them.", intro: "which parts are red flags?", optA: FLAG, optB: FINE, items: [
    { label: "Sender domain sableline-hr.net (not sableline.range)", a: true, note: "Lookalike domain - a tell." },
    { label: "'Sign in to confirm' link", a: true, note: "Credential-harvest link - a tell." },
    { label: "References a real upcoming policy update", a: false, note: "A real detail can be used by spear-phishers; on its own it isn't a red flag - but it doesn't make the rest safe." },
  ], hint: "The lookalike domain and the sign-in link are the tells." },
  { kind: "decision", title: "Verify", goal: "Finish it: HR 'needs' you to confirm your login on that link. Your move?", decision: { prompt: "The HR-lookalike email wants you to sign in on its link to confirm a contract. Do you?", options: [
    { text: "No - don't use the link; verify with HR out-of-band and report it.", correct: true, feedback: "Right - never authenticate via a link in an unsolicited message; verify through a known channel and report it." },
    { text: "Yes - sign in, since it's about your own employment contract.", feedback: "That's the trap - the link harvests your credentials. Verify out-of-band and go to the real portal yourself." },
    { text: "Reply to the email asking HR to confirm that it's genuine.", feedback: "The attacker may control that thread. Verify on a separate, known channel." },
    { text: "Open the link but only type your password if it looks like the real site.", feedback: "A lookalike login page is trivial to clone; 'looks real' is exactly the bait. Never log in via a link you were sent." },
  ] } },
];

function CapstoneChallenge({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useKeep("step", 0);
  const [won, setWon] = useKeep("won", false);
  const [cleared, setCleared] = useKeep("cleared", false);
  useFrameLabel(won ? "all steps done" : `step ${phase + 1} of ${CAP_STAGES.length}: ${CAP_STAGES[phase].title}`);
  function next() { if (phase + 1 < CAP_STAGES.length) { setPhase((p) => p + 1); setCleared(false); } else setWon(true); }
  const pct = (phase / CAP_STAGES.length) * 100;
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ fontFamily: MONO, fontSize: 11, color: C.mute }}>Sableline · full triage · step {Math.min(phase + 1, CAP_STAGES.length)} of {CAP_STAGES.length}</div>
      <div style={{ height: 6, borderRadius: 999, background: "rgba(255,255,255,0.07)", overflow: "hidden" }}><div style={{ height: "100%", width: `${won ? 100 : pct}%`, background: `linear-gradient(90deg, ${C.indigo}, ${C.amber})`, transition: "width .4s" }} /></div>
      {!won && <KeepScope key={phase} id={`s${phase}`}><StageView stage={CAP_STAGES[phase]} onSolved={() => setCleared(true)} /></KeepScope>}
      {!won && cleared && (
        <div className="co-anim co-pop" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", padding: "11px 14px", borderRadius: 10, background: "rgba(85,217,140,.08)", border: `1px solid ${C.green}55` }}>
          <span style={{ fontFamily: MONO, fontSize: 12.5, color: C.green, fontWeight: 700 }}>✓ Step {phase + 1} cleared</span>
          <Btn tone="g" onClick={next} style={{ marginLeft: "auto" }}>{phase + 1 < CAP_STAGES.length ? "Next step →" : "Finish the challenge →"}</Btn>
        </div>
      )}
      {won && (
        <div className="co-anim co-pop" style={{ textAlign: "center", padding: "20px", borderRadius: 14, background: "rgba(85,217,140,.08)", border: `1px solid ${C.green}55` }}>
          <div style={{ fontFamily: MONO, fontSize: 11, letterSpacing: ".2em", color: C.green, fontWeight: 700 }}>CHALLENGE COMPLETE</div>
          <div style={{ fontFamily: MONO, fontSize: 13.5, color: C.green, marginTop: 8 }}>flag{"{"}the_human_f1rewall_h3ld{"}"}</div>
          <p style={{ fontSize: 13.5, color: C.soft, lineHeight: 1.5, margin: "10px auto 14px", maxWidth: "48ch" }}>Triaged, named the tells, and verified instead of clicking - the human firewall held, start to finish.</p>
          <Btn tone="g" onClick={onDone}>Continue to the debrief →</Btn>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── module def ───────────────────────── */

export const MODULE13: ModuleDef = {
  code: "M-13",
  moduleNo: 13,
  title: "Social Engineering Defence",
  client: "Harbour Systems",
  brief:
    "A deep engagement defending the weakest link - people. The strongest systems still run on humans, and attackers know it. Harbour forwarded a batch of messages their staff received. Your job is purely to analyse and defend: triage the real from the cons, name exactly what gives each away, and make the right call on the dangerous ones. Then four field jobs for new clients, and a final challenge you run start to finish. You never write a con - you only learn to see them.",
  industry: {
    tag: "The strongest defences still run on people, and attackers know it. One convincing message can beat them all.",
    readLine: "a 2 minute read before you reply",
    enginesTitle: "The defences that stop a con",
    whyPunch: "The firewall is the person.",
    motif: { pre: "caller: 'IT here, reset my MFA' -> ", hit: "hang up, call back on the official line", note: "a convincing voice is not proof" },
    primer: {
      term: "Social engineering",
      what: "Social engineering is hacking people instead of computers. Instead of breaking code, the attacker tricks a person into helping them: a convincing email, a phone call pretending to be IT or the boss, an urgent request that rushes you past your doubts. It works because it targets trust, fear and helpfulness, which no firewall can patch.",
      example: "\"Hi, it's IT. I need your login to fix your account urgently.\"",
      returns: "That message has no virus and no exploit, just pressure and a plausible story. The defence isn't a better firewall; it's learning to spot the tells and to verify any risky request through a channel you already trust, which is exactly what you will practise here.",
    },
    learn: [
      "Triage phishing from legitimate mail, analysing only, never replying.",
      "Name the exact red flags that give a con away.",
      "Make the right move on a pressured request: verify out-of-band.",
      "Judge the genuinely tricky messages that aren't obvious either way.",
    ],
    engines: [
      { name: "Awareness training + phishing sims", color: "#4ade80", blurb: "Safe fake phishing (KnowBe4, GoPhish) that trains staff to spot and report the real thing.", here: true, icon: "mail" },
      { name: "SPF / DKIM / DMARC", color: "#5fe6ff", blurb: "Email checks that block spoofed 'from' addresses before they reach the inbox.", icon: "shield" },
      { name: "Secure email gateway", color: "#8b7bff", blurb: "Scans incoming mail and links, quarantining phishing and malicious attachments.", icon: "shield" },
      { name: "Phishing-resistant MFA / passkeys", color: "#ffb347", blurb: "The backstop: even a stolen password or code can't be used on a fake site.", icon: "key" },
    ],
    headline: {
      masthead: "THE PRETEXT POST",
      dateline: "2023 · COMPANY FILING + INCIDENT REPORTING",
      title: "One phone call to the help desk took down a casino empire",
      body: "Attackers found an MGM Resorts employee on LinkedIn, then simply phoned the IT help desk pretending to be them and talked the agent into resetting their login and MFA. No malware, no exploit, just a convincing call. From there they seized MGM's identity systems; casinos and hotels ran on paper for about ten days, and MGM put the hit at around $100 million.",
      stat: "$100M",
      statLabel: "FROM ONE CONVINCING PHONE CALL",
      why: "A billion-dollar company's technology was beaten by a phone call. People are the real attack surface, which is why spotting and stopping a con is a core security skill, not an optional one.",
    },
    realWorld:
      "Most breaches don't start with clever code; they start with a person being tricked. Phishing emails, fake IT calls, urgent requests from the 'boss', all aimed at trust and pressure rather than software. No firewall stops a convincing message, so the defence is people who can spot the tells, plus a simple habit: verify any risky request through a channel you already trust before you act.",
    now: {
      stat: "$2.77B",
      statLabel: "lost to email-con (BEC) scams in 2024 (FBI)",
      body: "Tricking people is big business: the FBI logged $2.77 billion lost to business email compromise (targeted email cons) in 2024, and Verizon found 68% of breaches involve a human element. No technical control stops a convincing message, which is why this defence trains the person, not just the firewall.",
    },
    recent: {
      year: "2024",
      title: "A deepfake video call, $25 million gone",
      body: "In 2024 a finance worker at the engineering firm Arup joined a video call with people who looked and sounded like the company's CFO and colleagues. Every one of them was an AI deepfake. Convinced it was real, the worker made transfers totalling about $25 million. Social engineering with an AI face and voice.",
    },
    ahead:
      "AI is turbo-charging the con: criminals clone voices and faces for real-time deepfake calls, and use chatbots to write flawless, personalised phishing at massive scale, erasing the old bad-spelling giveaway. Microsoft's 2025 testing found AI-written phishing far more effective than human-written. The same AI powers the defence too, filters and anomaly detection that flag a fake sender or an out-of-character request, but the human habit of verifying matters more than ever.",
    role:
      "This is day-one knowledge for security-awareness managers, SOC analysts and security consultants, and for the red-teamers who test it. The human layer is where most attacks are won or lost.",
    roles: ["Security awareness manager", "SOC analyst", "Security consultant", "Social-engineering tester"],
  },
  lesson: {
    blocks: [
      { h: "Hacking the human", body: "Social engineering is manipulating people into doing something unsafe - handing over a password, clicking a link, paying an invoice. It sidesteps every technical control because it targets the person, not the system. The best firewall in the world doesn't help if someone is talked into opening the door themselves." },
      { h: "Phishing and pretexting", body: "The two you'll meet most are phishing - fake messages sent at scale to harvest credentials or deliver malware - and pretexting, where the attacker invents a believable story and role (IT support, a supplier, the CEO) to make a request seem legitimate. Spear phishing is phishing tailored to you specifically, using real details to seem credible. On the phone it's called vishing." },
      { h: "The tells", body: "Cons share a fingerprint. Urgency and fear ('your account will be locked in 2 hours'). An authority you can't easily question ('the CEO needs this now'). A sender address that's almost-but-not-quite right, or a personal webmail standing in for a work one. A link whose text and real destination don't match. And a request that's irreversible - a password, a payment, gift-card codes. One tell is a reason to slow down; several together is a con." },
      { h: "The one habit that beats them", body: "Against the whole category, one habit wins: verify any sensitive request out-of-band. Don't reply to the message (the attacker controls that thread); confirm through a separate, trusted channel - a phone call to a known number. A bank-detail change, a payment, a credential request - verified independently, every con falls apart, no matter how convincing or how real the sender looks." },
      { h: "Why we only analyse", body: "In this course you learn to recognise and defend against social engineering - never to perform it. Technical attacks here happen against fake systems that can't be harmed; a person can be, so human-targeted manipulation stays strictly analysis-only. Spotting the con is the skill that matters, and it is entirely a defensive one." },
    ],
    Interactive: SpotLab,
    summary: [
      "Social engineering targets people, bypassing technical controls entirely.",
      "Phishing (at scale), spear phishing (targeted), pretexting and vishing are the common forms.",
      "The tells: urgency, authority, lookalike/personal sender, mismatched link, irreversible request.",
      "The winning habit: verify any sensitive request out-of-band on a known channel - never reply to the message.",
      "This module is analysis and defence only; you learn to see cons, never to run them.",
    ],
    check: {
      q: "Which combination most strongly signals a phishing email?",
      options: [
        { text: "Urgency, a lookalike sender, and a link asking for your password.", correct: true, feedback: "Right - urgency, a lookalike or personal sender address, and a password link are the classic credential phish." },
        { text: "A plain subject line and a familiar sender on the correct domain.", feedback: "That describes ordinary legitimate mail, not a phish." },
        { text: "An email that happens to contain no links or attachments at all.", feedback: "Links aren't required for mail to be legitimate or malicious - judge by the tells, not link-presence alone." },
        { text: "Several careful paragraphs of long, detailed, well-written text.", feedback: "Length says nothing about intent; the tells (sender, urgency, request) are what matter." },
      ],
    },
  },
  glossary: GLOSSARY,
  Consolidation: ConsolidationDrills,
  Capstone: CapstoneChallenge,
  scope: {
    target: "Harbour Systems · forwarded staff messages (copies)",
    inScope: "analysing, classifying and judging the provided messages; the consolidation clients in each drill",
    offLimits: "crafting or sending any social-engineering message, contacting senders - analysis only",
    timebox: "this session",
  },
  handler: "You're defending people today, and you only analyse - never reply or send. Read each message and ask: who's it really from, what does it want, and how hard is it pushing? Name the tell on each, and on the dangerous ones, choose to verify out-of-band rather than act.",
  hint: "Work the stages in order. Lookalike/personal senders, urgency, mismatched links and irreversible requests are the tells. For any money or credential request, the right answer is always to verify out-of-band on a known number - never reply to the message.",
  plan: [
    { label: "Triage the inbox", goal: "Classify each forwarded message as a phish or legitimate. Analyse only, never reply." },
    { label: "Name the tells", goal: "Break a suspicious email into parts and mark each element a red flag or normal." },
    { label: "Verify", goal: "A CEO gift-card request arrives. Decide the right move, which is to verify out-of-band." },
    { label: "The hard call", goal: "Not every odd message is a con, and not every polished one is safe. Judge the tricky one." },
  ],
  Act: SocEngAct,
  flag: "flag{ph1sh_n0t_cl1cked}",
  defend: {
    blocks: [
      { h: "Make the human safer", body: "You can't patch people, but you can build guardrails. Email authentication (SPF, DKIM, DMARC) blocks a lot of spoofed senders. A banner on all external mail reminds staff to be careful. A one-click 'report phishing' button turns every employee into a sensor. And a firm rule that any money or credential request is verified out-of-band - a phone call on a known number - defeats CEO-fraud regardless of how convincing the message is." },
      { h: "Train the instinct, not the fear", body: "The goal isn't to make people paranoid; it's to make slowing-down automatic when the tells appear. Regular, blame-free awareness training and simulated-phishing exercises build that instinct. People who feel safe reporting a mistake report it fast - and fast reporting is what turns a near-miss into a non-event instead of a breach." },
      { h: "Assume one will land", body: "Enough messages, and eventually one gets a click - so defend in depth beyond the inbox. MFA means a phished password alone isn't enough. Least privilege limits what a compromised account can reach. And rehearsed reporting and response (the last two modules) contain the fallout fast. The human layer and the technical layers back each other up." },
    ],
    Interactive: BestDefenceLab,
    check: {
      q: "Even with great training, someone will eventually enter their password on a fake login page. What limits the damage when that happens?",
      options: [
        { text: "MFA or passkeys, so a stolen password alone isn't enough for the attacker to get in.", correct: true, feedback: "Right - training reduces clicks but can't stop them all. A second factor or a passkey means a phished password on its own won't unlock the account." },
        { text: "A better-tuned spam filter that catches more of the phishing emails before they arrive.", feedback: "A filter catches bulk phishing, but a targeted message still lands - and once the password's typed in, the filter has already been bypassed. MFA limits what a stolen password achieves." },
        { text: "Forcing everyone to use much longer passwords that are harder to guess.", feedback: "A phished password is handed straight to the attacker whatever its length; length stops guessing, not phishing. MFA is what blunts a stolen one." },
        { text: "Making sure up-to-date antivirus is running on every machine in the organisation.", feedback: "Antivirus looks for malware, but credential phishing steals a password without any - a second factor is what stops that stolen password working." },
      ],
    },
  },
  finding: {
    title: "Phishing and pretexting reaching staff inboxes",
    where: "Harbour Systems · staff email · credential phish + CEO-fraud + supplier BEC",
    severity: "Medium",
    cvss: "5.3",
    impact: "Convincing phishing, CEO-fraud and supplier bank-change messages are reaching staff inboxes. A single click or compliant employee could hand over credentials or make an irreversible payment, bypassing technical controls entirely.",
    fix: "Enforce SPF/DKIM/DMARC, banner external mail, add a report-phishing button, mandate out-of-band verification for money/credential and bank-detail requests, require MFA, and run blame-free awareness training.",
  },
  cheatsheet: {
    title: "Social engineering defence quick reference",
    blurb: "How a con works, how to spot it, and how to stop it, in plain words. You do not need to memorise any of it: it lives here, open it whenever you like.",
    sample: {
      caption: "Every con is a message plus pressure. Here are three classics, the tell in each, and what to actually do.",
      cols: ["the message says", "the tell", "the right move"],
      rows: [
        ["'Urgent: buy gift cards for the CEO'", "urgency + odd request + money", "verify on a known number, don't reply"],
        ["'IT here, confirm your password'", "no one real asks for your password", "hang up, call IT on the official line"],
        ["login link to paypa1-secure.com", "lookalike domain", "don't click; go to the real site directly"],
      ],
    },
    groups: [
      {
        heading: "How the con works",
        entries: [
          { code: "phishing", what: "A fake message (usually email) that tricks you into clicking, logging in, or paying.", example: "a 'reset your password' email to a fake site" },
          { code: "pretexting / vishing", what: "A made-up story, often by phone, pretending to be IT, the boss or a supplier.", example: "'IT here, I need your code to fix your account'" },
          { code: "the levers", what: "Urgency, authority, fear and helpfulness, used to rush you past your doubts.", example: "'do this NOW or the deal falls through'" },
          { code: "BEC", what: "Business email compromise: impersonating an exec or supplier to redirect a payment.", example: "a fake invoice with new bank details" },
        ],
      },
      {
        heading: "Spotting it (the tells)",
        entries: [
          { code: "lookalike sender", what: "A display name or domain that's almost right but not quite.", example: "ceo@company-support.com, paypa1.com" },
          { code: "urgency + secrecy", what: "Pressure to act fast and not check with anyone.", example: "'urgent, keep this between us'" },
          { code: "mismatched links", what: "The link text and the real destination don't match. Hover to check.", example: "'account.bank.com' that goes to evil.ru" },
          { code: "irreversible request", what: "Money, gift cards, credentials or a bank-detail change: things you can't undo.", example: "'send the payment to this new account'" },
        ],
      },
      {
        heading: "Stopping it (the defence)",
        entries: [
          { code: "verify out-of-band", what: "For any risky request, confirm on a channel you already trust, never by replying.", example: "call the boss on their known number" },
          { code: "never share credentials", what: "No legitimate IT or bank will ever ask for your password or MFA code.", example: "hang up on anyone who does" },
          { code: "report it", what: "Forward suspected phishing to security so they can warn everyone and block it.", example: "the 'report phishing' button" },
          { code: "passkeys / MFA", what: "The technical backstop: a passkey can't be handed to a fake site, so a trick alone fails.", example: "sign in with a passkey, not a password" },
        ],
      },
    ],
  },
  briefing: {
    introAudio: "/operators/briefings/m13-intro.mp3",
    introBlurb: "A one-minute brief from your handler: what you'll learn in this module, and why it matters.",
    outroAudio: "/operators/briefings/m13-outro.mp3",
    outroBlurb: "Your handler's debrief: what you can now do, and the one idea to carry forward.",
  },
  takeaway: "No technical control stops a convincing message. Verify any money, credential or bank-change request out-of-band, on a number you already trust.",
  outcome: [
    "Triage an inbox into phishing and legitimate mail, telling a lookalike sender and credential bait from a genuine message.",
    "Name the tells in a suspicious message - urgency, authority, a lookalike or personal sender, a mismatched link, an irreversible request.",
    "Defeat a CEO-fraud or supplier bank-change request by verifying it out-of-band on a known number rather than replying to the message.",
    "Harden the human layer with SPF, DKIM and DMARC, a report-phishing button, external-mail banners and blame-free training.",
  ],
  rep: 50,
  repRank: "Lead Operator",
  repTo: "625 / 1000 to Principal",
  next: "NEXT MODULE · Disclosure & Reporting →",
};

export default function Module13() {
  return <Engagement mod={MODULE13} />;
}
