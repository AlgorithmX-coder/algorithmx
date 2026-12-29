/* WREN's spoken feedback in an Explorers extension (UAT 2026-12-28: "only
 * the intros are read aloud"). Every piece of feedback the learner reads on
 * an answer, and every debrief question, has its own clip, and each clip
 * says exactly the words on screen. One narration block = one clip.
 *
 * Pure: the player asks here for the text it shows AND the clip it plays,
 * so the two can never drift apart, and content.test.ts checks every line
 * against WREN's script (scripts/wren-voice-scripts/missionNNext.mjs) and
 * that its recording exists.
 *
 * Options are not read aloud, the same as the case's own skill checks: WREN
 * reads the question, the learner reads the choices. */

import type { ExplorersExtension, ForensicsItem, InboxMessage } from "./types";
import { forensicsStage, inboxStage, isUrgent, responseStage } from "./logic";

/** A line WREN says: the words on screen and the clip that says them. */
export type Line = { text: string; voice: string };

const clip = (ext: ExplorersExtension, name: string) => `/audio/wren/m${String(ext.caseNo).padStart(2, "0")}-ext-${name}.mp3`;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* ---------------------------------------------------------- stage 1 */

/** Filed right: how it feels, then who really sent it. */
export function inboxRight(ext: ExplorersExtension, m: InboxMessage): Line {
  return { text: `${m.feelingNote} ${m.addressNote}`, voice: clip(ext, `s1-${m.id}`) };
}

const FEELING_URGENT = "Look at the feeling again. Something in this message is pushing you: fear, greed or rush.";
const FEELING_CALM = "Look at the feeling again. Is anything here really scaring you, tempting you or rushing you?";
const ADDRESS = "The feeling can't settle real or fake. Check the address, and read its last two chunks.";

/** Filed wrong: says which half was wrong, never which box is right. */
export function inboxWrong(ext: ExplorersExtension, m: InboxMessage, r: { feelingWrong: boolean; verdictWrong: boolean }): Line {
  const urgent = isUrgent(m.feeling);
  const feeling = urgent ? FEELING_URGENT : FEELING_CALM;
  const mood = urgent ? "urgent" : "calm";
  if (r.feelingWrong && r.verdictWrong) return { text: `${feeling} ${ADDRESS}`, voice: clip(ext, `s1-hint-both-${mood}`) };
  if (r.feelingWrong) return { text: `${feeling} You got real or fake right.`, voice: clip(ext, `s1-hint-feeling-${mood}`) };
  return { text: `You got the feeling right. ${ADDRESS}`, voice: clip(ext, "s1-hint-address") };
}

export function inboxSolved(ext: ExplorersExtension): Line {
  return { text: inboxStage(ext).solved, voice: clip(ext, "s1-solved") };
}

/* ---------------------------------------------------------- stage 2 */

/** Question 1 right: confirms the call and nothing more, so question 2
 *  ("Why?") is still the learner's to answer (UAT 2026-12-28). */
export function verdictRight(ext: ExplorersExtension, item: ForensicsItem): Line {
  return item.real
    ? { text: `Right. It really is ${item.brand}. Now, why?`, voice: clip(ext, `s2-yes-${slug(item.brand)}`) }
    : { text: "Right. It's a disguise. Now, why?", voice: clip(ext, "s2-yes-disguise") };
}

/** Question 1 wrong: points back at the rule, never at the trick. */
export function verdictWrong(ext: ExplorersExtension, item: ForensicsItem): Line {
  return {
    text: `Not quite. Use the rule: find the first single slash and read the two chunks just before it. Is that ${item.brandDomain}?`,
    voice: clip(ext, `s2-no-${slug(item.brand)}`),
  };
}

/** Question 2: why this reason is right or wrong for this address. `i` is the reason's place in the content. */
export function reasonLine(ext: ExplorersExtension, item: ForensicsItem, i: number): Line {
  return { text: item.reasons[i].why, voice: clip(ext, `s2-${item.id}-${i + 1}`) };
}

export function forensicsSolved(ext: ExplorersExtension): Line {
  return { text: forensicsStage(ext).solved, voice: clip(ext, "s2-solved") };
}

/* ---------------------------------------------------------- stage 3 */

/** What happens, why, and (when wrong) the nudge to try again. `i` is the option's place in the content. */
export function responseLine(ext: ExplorersExtension, stepIdx: number, i: number): Line {
  const step = responseStage(ext).steps[stepIdx];
  const o = step.options[i];
  return { text: `${o.outcome} ${o.why}${o.correct ? "" : ` ${TRY_STEP}`}`, voice: clip(ext, `s3-${step.id}-${i + 1}`) };
}
export const TRY_STEP = "Try this step again.";

export function responseSolved(ext: ExplorersExtension): Line {
  return { text: responseStage(ext).solved, voice: clip(ext, "s3-solved") };
}

/* ---------------------------------------------------------- agent debrief */

export function questionLine(ext: ExplorersExtension, qi: number): Line {
  return { text: ext.reflection[qi].q, voice: clip(ext, `q${qi + 1}`) };
}

/** The reason for a debrief option, plus the nudge when it is wrong. */
export function answerLine(ext: ExplorersExtension, qi: number, i: number): Line {
  const o = ext.reflection[qi].options[i];
  return { text: `${o.reason}${o.correct ? "" : ` ${TRY_AGAIN}`}`, voice: clip(ext, `q${qi + 1}-${i + 1}`) };
}
export const TRY_AGAIN = "Have another go.";

/* ---------------------------------------------------------- every line */

/** Every feedback line and debrief question WREN can say, keyed by clip.
 *  The intros and closing line are not here: they live on the content. */
export function feedbackLines(ext: ExplorersExtension): Line[] {
  const inbox = inboxStage(ext), fx = forensicsStage(ext), rs = responseStage(ext);
  const out: Line[] = [];
  for (const m of inbox.messages) {
    out.push(inboxRight(ext, m));
    for (const r of [{ feelingWrong: true, verdictWrong: true }, { feelingWrong: true, verdictWrong: false }, { feelingWrong: false, verdictWrong: true }]) out.push(inboxWrong(ext, m, r));
  }
  out.push(inboxSolved(ext));
  for (const it of fx.items) {
    out.push(verdictRight(ext, it), verdictWrong(ext, it));
    it.reasons.forEach((_, i) => out.push(reasonLine(ext, it, i)));
  }
  out.push(forensicsSolved(ext));
  rs.steps.forEach((st, s) => st.options.forEach((_, i) => out.push(responseLine(ext, s, i))));
  out.push(responseSolved(ext));
  ext.reflection.forEach((q, qi) => {
    out.push(questionLine(ext, qi));
    q.options.forEach((_, i) => out.push(answerLine(ext, qi, i)));
  });
  // one clip per line: the same clip may be asked for twice (a shared hint), never for two different texts
  const seen = new Map<string, Line>();
  for (const l of out) {
    const had = seen.get(l.voice);
    if (had && had.text !== l.text) throw new Error(`clip ${l.voice} would say two different things`);
    seen.set(l.voice, l);
  }
  return [...seen.values()];
}
