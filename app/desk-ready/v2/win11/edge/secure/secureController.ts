/* Signing in on the practice web, the state side: the HR site's sign-in
 * (password, a forced change, then a sign-in request to the phone with a
 * number to match), the Authenticator app on the phone, and the lookalike
 * sign-in page a scam link opens, which keeps nothing. What is typed lives
 * on the open tab only, in memory; the remembered computer keeps a
 * fingerprint of the password, never the password. No React here. */

import type { EventInput, SimState } from "../../types";
import type { EdgeState, EdgeTab } from "../state";
import { answerMfa, newMatchNumber, pwFacts, pwPrint, siteRefuses, type MfaPrompt } from "../../web/secure";
import { HR_SIGNIN, ME_FOR_PASSWORDS, isHrSignIn, isLookalike, type FakeTab, type SignInTab } from "./secureData";

export interface SecureBase {
  get: () => SimState;
  set: (fn: (s: SimState) => SimState) => void;
  emit: (e: EventInput) => void;
  now: () => number;
  edOf: (id: string) => EdgeState | undefined;
  patch: (id: string, fn: (e: EdgeState) => EdgeState) => void;
  navigate: (id: string, url: string) => void;
}

export type SecureController = ReturnType<typeof createSecureController>;

const HR_HOME = "https://hr.northfieldsupplies.example/";

export function createSecureController(b: SecureBase) {
  const { get, set, emit } = b;
  const tabOf = (id: string): EdgeTab | undefined => {
    const e = b.edOf(id);
    return e ? e.tabs[e.active] : undefined;
  };
  const urlOf = (t: EdgeTab) => t.history[t.index];
  const patchTab = (id: string, fn: (t: EdgeTab) => EdgeTab) => b.patch(id, (e) => ({ ...e, tabs: e.tabs.map((t, i) => (i === e.active ? fn(t) : t)) }));

  /* ----- the HR site's sign-in ----- */

  const blank = (url: string): SignInTab => ({ url, stage: "password", password: "", current: "", next: "", confirm: "", error: null });
  function signin(id: string): SignInTab | null {
    const t = tabOf(id);
    if (!t || !isHrSignIn(urlOf(t))) return null;
    return t.signin && t.signin.url === urlOf(t) ? t.signin : blank(urlOf(t));
  }
  const patchSignin = (id: string, fn: (x: SignInTab) => SignInTab) => {
    const x = signin(id);
    if (x) patchTab(id, (t) => ({ ...t, signin: fn(x) }));
  };
  function setField(id: string, field: "password" | "current" | "next" | "confirm", value: string) {
    patchSignin(id, (x) => ({ ...x, [field]: value, error: null }));
  }
  /** "Change your password" on the sign-in page. */
  function startChange(id: string) {
    patchSignin(id, (x) => ({ ...x, stage: "change", current: "", next: "", confirm: "", error: null }));
  }
  function backToSignIn(id: string) {
    patchSignin(id, (x) => ({ ...x, stage: "password", password: "", error: null }));
  }

  /** Sign in: the password against the fingerprint the site keeps. */
  function submitPassword(id: string) {
    const x = signin(id);
    if (!x) return;
    const acc = get().web.account;
    if (!x.password) {
      emit({ type: "signInTried", ok: false, site: "Northfield HR", why: "empty" });
      return patchSignin(id, (y) => ({ ...y, error: "Enter your password." }));
    }
    if (acc && pwPrint(x.password) !== acc.print) {
      emit({ type: "signInTried", ok: false, site: "Northfield HR", why: "wrong" });
      return patchSignin(id, (y) => ({ ...y, password: "", error: "Your password is incorrect. Check it and try again. If you have forgotten it, ask IT to reset it." }));
    }
    emit({ type: "signInTried", ok: true, site: "Northfield HR" });
    if (acc?.mustChange) return patchSignin(id, (y) => ({ ...y, stage: "change", current: "", next: "", confirm: "", password: "", error: null }));
    /* a sign-in request goes to the phone, with a number to match */
    const before = (get().web.mfa ?? []).slice(-1)[0];
    const prompt: MfaPrompt = { id: `mfa-${b.now()}`, kind: "signin", number: newMatchNumber(b.now() / 7, before?.number), app: "Northfield Supplies", place: "Leicester, United Kingdom", at: b.now() };
    set((s) => ({ ...s, web: { ...s.web, mfa: [...(s.web.mfa ?? []), prompt] } }));
    patchSignin(id, (y) => ({ ...y, stage: "mfa", password: "", promptId: prompt.id, error: null }));
  }

  /** Change password: current, new, and the new one again. */
  function submitChange(id: string) {
    const x = signin(id);
    if (!x) return;
    const acc = get().web.account;
    let err: string | null = null;
    if (acc && pwPrint(x.current) !== acc.print) err = "Your current password is incorrect.";
    else err = siteRefuses(x.next, x.confirm);
    if (err) {
      emit({ type: "pwChangeError", message: err });
      return patchSignin(id, (y) => ({ ...y, error: err }));
    }
    const facts = pwFacts(x.next, ME_FOR_PASSWORDS, x.current);
    set((s) => ({ ...s, web: { ...s.web, account: { print: pwPrint(x.next), mustChange: false } } }));
    emit({ type: "pwChanged", facts });
    patchSignin(id, (y) => ({ ...y, stage: "again", current: "", next: "", confirm: "", password: "", error: null }));
  }

  /* ----- the phone: the Authenticator app ----- */

  /** The request showing on the phone now: shown, not yet answered. */
  function waiting(): MfaPrompt | undefined {
    return (get().web.mfa ?? []).filter((p) => !p.answer && p.shown).slice(-1)[0];
  }
  /** The request answered last, for a moment after (the phone says what happened). */
  function lastAnswered(within = 6000): MfaPrompt | undefined {
    const now = b.now();
    return (get().web.mfa ?? []).filter((p) => p.answer && p.answeredAt && now - p.answeredAt < within).slice(-1)[0];
  }
  /** Requests a step lays out arrive after their wait; each shows once its time comes. */
  function tick() {
    const list = get().web.mfa;
    if (!list?.length) return;
    const now = b.now();
    if (list.some((p) => p.at === undefined && !p.answer)) set((s) => ({ ...s, web: { ...s.web, mfa: (s.web.mfa ?? []).map((p) => (p.at === undefined && !p.answer ? { ...p, at: now + (p.afterMs ?? 0) } : p)) } }));
    const due = (get().web.mfa ?? []).filter((p) => !p.answer && !p.shown && p.at !== undefined && p.at <= now);
    if (!due.length) return;
    set((s) => ({ ...s, web: { ...s.web, mfa: (s.web.mfa ?? []).map((p) => (due.some((d) => d.id === p.id) ? { ...p, shown: true } : p)) } }));
    for (const p of due) emit({ type: "mfaShown", id: p.id, kind: p.kind });
  }
  function setTyped(promptId: string, typed: string) {
    set((s) => ({ ...s, web: { ...s.web, mfa: (s.web.mfa ?? []).map((p) => (p.id === promptId ? { ...p, typed: typed.replace(/[^0-9]/g, "").slice(0, 2) } : p)) } }));
  }
  /** Yes (with the number typed) or No, it's not me. */
  function answer(promptId: string, choice: "yes" | "no", typed: string) {
    const p = (get().web.mfa ?? []).find((x) => x.id === promptId);
    if (!p || p.answer) return;
    const a = answerMfa(p, choice, typed);
    set((s) => ({ ...s, web: { ...s.web, mfa: (s.web.mfa ?? []).map((x) => (x.id === promptId ? { ...x, answer: a, answeredAt: b.now() } : x)) } }));
    emit({ type: "mfaAnswered", id: p.id, kind: p.kind, answer: a! });
    /* the sign-in page waiting on it moves on */
    for (const w of get().wm.wins.filter((x) => x.app === "edge")) {
      const e = b.edOf(w.id);
      e?.tabs.forEach((t, i) => {
        if (t.signin?.promptId !== promptId) return;
        const next: SignInTab =
          a === "approved"
            ? { ...t.signin, stage: "done", error: null, promptId: undefined }
            : { ...t.signin, stage: "password", promptId: undefined, error: a === "denied" ? "The sign-in request was denied on your phone. Sign in again if it was you." : "The number you typed on your phone didn't match. Sign in again, and type the number this page shows." };
        b.patch(w.id, (x) => ({ ...x, tabs: x.tabs.map((y, k) => (k === i ? { ...y, signin: next } : y)) }));
        if (a === "approved") {
          emit({ type: "signedIn", site: "Northfield HR" });
          setTimeout(() => {
            const ee = b.edOf(w.id);
            const tt = ee?.tabs[ee.active];
            if (tt && isHrSignIn(urlOf(tt)) && tt.signin?.stage === "done") b.navigate(w.id, HR_HOME);
          }, 1400);
        }
      });
    }
  }

  /* ----- a lookalike sign-in page (from a scam link) ----- */

  function fake(id: string): FakeTab | null {
    const t = tabOf(id);
    if (!t || !isLookalike(urlOf(t))) return null;
    return t.fake && t.fake.url === urlOf(t) ? t.fake : { url: urlOf(t), stage: "email", typedEmail: false, typedPassword: false };
  }
  const patchFake = (id: string, fn: (x: FakeTab) => FakeTab) => {
    const x = fake(id);
    if (x) patchTab(id, (t) => ({ ...t, fake: fn(x) }));
  };
  /** Something typed in a box: noted once, the words themselves never kept. */
  function fakeTyped(id: string, field: "email" | "password") {
    const x = fake(id);
    if (!x) return;
    if (field === "email" ? x.typedEmail : x.typedPassword) return;
    patchFake(id, (y) => ({ ...y, ...(field === "email" ? { typedEmail: true } : { typedPassword: true }) }));
    emit({ type: "fakeTyped", url: x.url, field });
  }
  function fakeNext(id: string) {
    patchFake(id, (y) => ({ ...y, stage: "password" }));
  }
  function fakeSubmit(id: string) {
    const x = fake(id);
    if (!x) return;
    emit({ type: "fakeSubmitted", url: x.url, password: x.typedPassword });
    patchFake(id, (y) => ({ ...y, stage: "caught" }));
  }

  /** "Do it for me" only: the practice account takes this password, as if IT
   * had set it (the learner's own password is never kept, so it cannot be
   * typed for them). No event: nothing the learner did. */
  function usePassword(pw: string) {
    set((s) => ({ ...s, web: { ...s.web, account: { print: pwPrint(pw), mustChange: false } } }));
  }

  return { signin, setField, startChange, backToSignIn, submitPassword, submitChange, waiting, lastAnswered, tick, setTyped, answer, fake, fakeTyped, fakeNext, fakeSubmit, usePassword, HR_SIGNIN };
}
