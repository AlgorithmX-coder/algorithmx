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
 * A stage's clips are named for its place ("s1-", "s2-", "s3-"), whatever
 * its kind, so Case 001's names are the ones it was recorded with.
 *
 * Options are not read aloud, the same as the case's own skill checks: WREN
 * reads the question, the learner reads the choices. */

import type { ExplorersExtension, ForensicsItem, InboxMessage, SortItem, SpotLine, StageKind, VerdictItem } from "./types";
import { forensicsStage, inboxStage, isUrgent, responseStage, sortStage, spotStage, stageNo, verdictStage } from "./logic";

/** A line WREN says: the words on screen and the clip that says them. */
export type Line = { text: string; voice: string };

const clip = (ext: ExplorersExtension, name: string) => `/audio/wren/m${String(ext.caseNo).padStart(2, "0")}-ext-${name}.mp3`;
/** A clip of the stage of this kind: "s2-..." when it is stage 2. */
const stageClip = (ext: ExplorersExtension, kind: StageKind, name: string) => clip(ext, `s${stageNo(ext, kind)}-${name}`);
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* ---------------------------------------------------------- inbox */

/** Filed right: how it feels, then who really sent it. */
export function inboxRight(ext: ExplorersExtension, m: InboxMessage): Line {
  return { text: `${m.feelingNote} ${m.addressNote}`, voice: stageClip(ext, "inbox", m.id) };
}

const FEELING_URGENT = "Look at the feeling again. Something in this message is pushing you: fear, greed or rush.";
const FEELING_CALM = "Look at the feeling again. Is anything here really scaring you, tempting you or rushing you?";
const ADDRESS = "The feeling can't settle real or fake. Check the address, and read its last two chunks.";

/** Filed wrong: says which half was wrong, never which box is right. */
export function inboxWrong(ext: ExplorersExtension, m: InboxMessage, r: { feelingWrong: boolean; verdictWrong: boolean }): Line {
  const urgent = isUrgent(m.feeling);
  const feeling = urgent ? FEELING_URGENT : FEELING_CALM;
  const mood = urgent ? "urgent" : "calm";
  if (r.feelingWrong && r.verdictWrong) return { text: `${feeling} ${ADDRESS}`, voice: stageClip(ext, "inbox", `hint-both-${mood}`) };
  if (r.feelingWrong) return { text: `${feeling} You got real or fake right.`, voice: stageClip(ext, "inbox", `hint-feeling-${mood}`) };
  return { text: `You got the feeling right. ${ADDRESS}`, voice: stageClip(ext, "inbox", "hint-address") };
}

export function inboxSolved(ext: ExplorersExtension): Line {
  return { text: inboxStage(ext).solved, voice: stageClip(ext, "inbox", "solved") };
}

/* ---------------------------------------------------------- forensics */

/** Question 1 right: confirms the call and nothing more, so question 2
 *  ("Why?") is still the learner's to answer (UAT 2026-12-28). */
export function verdictRight(ext: ExplorersExtension, item: ForensicsItem): Line {
  return item.real
    ? { text: `Right. It really is ${item.brand}. Now, why?`, voice: stageClip(ext, "forensics", `yes-${slug(item.brand)}`) }
    : { text: "Right. It's a disguise. Now, why?", voice: stageClip(ext, "forensics", "yes-disguise") };
}

/** Question 1 wrong: points back at the rule, never at the trick. */
export function verdictWrong(ext: ExplorersExtension, item: ForensicsItem): Line {
  return {
    text: `Not quite. Use the rule: find the first single slash and read the two chunks just before it. Is that ${item.brandDomain}?`,
    voice: stageClip(ext, "forensics", `no-${slug(item.brand)}`),
  };
}

/** Question 2: why this reason is right or wrong for this address. `i` is the reason's place in the content. */
export function reasonLine(ext: ExplorersExtension, item: ForensicsItem, i: number): Line {
  return { text: item.reasons[i].why, voice: stageClip(ext, "forensics", `${item.id}-${i + 1}`) };
}

export function forensicsSolved(ext: ExplorersExtension): Line {
  return { text: forensicsStage(ext).solved, voice: stageClip(ext, "forensics", "solved") };
}

/* ---------------------------------------------------------- response */

/** What happens, why, and (when wrong) the nudge to try again. `i` is the option's place in the content. */
export function responseLine(ext: ExplorersExtension, stepIdx: number, i: number): Line {
  const step = responseStage(ext).steps[stepIdx];
  const o = step.options[i];
  return { text: `${o.outcome} ${o.why}${o.correct ? "" : ` ${TRY_STEP}`}`, voice: stageClip(ext, "response", `${step.id}-${i + 1}`) };
}
export const TRY_STEP = "Try this step again.";

export function responseSolved(ext: ExplorersExtension): Line {
  return { text: responseStage(ext).solved, voice: stageClip(ext, "response", "solved") };
}

/* ---------------------------------------------------------- spot */

/** A tapped line: why it gives the game away, or why it is fine to leave. */
export function spotLine(ext: ExplorersExtension, line: SpotLine): Line {
  return { text: line.why, voice: stageClip(ext, "spot", line.id) };
}
/** A document's closing line, once every giveaway in it is found (the last
 *  document closes with the stage's line instead). */
export function spotDocDoneLine(ext: ExplorersExtension, docIdx: number): Line {
  const st = spotStage(ext);
  const doc = st.docs[docIdx];
  return docIdx === st.docs.length - 1 || !doc.done ? spotSolved(ext) : { text: doc.done, voice: stageClip(ext, "spot", `${doc.id}-done`) };
}
export function spotSolved(ext: ExplorersExtension): Line {
  return { text: spotStage(ext).solved, voice: stageClip(ext, "spot", "solved") };
}

/* ---------------------------------------------------------- sort */

/** Sorted right: why it belongs in that bin. */
export function sortRight(ext: ExplorersExtension, item: SortItem): Line {
  return { text: item.why, voice: stageClip(ext, "sort", item.id) };
}
/** Sorted wrong: a nudge back to the rule. */
export function sortWrong(ext: ExplorersExtension, item: SortItem): Line {
  return { text: item.hint, voice: stageClip(ext, "sort", `${item.id}-hint`) };
}
export function sortSolved(ext: ExplorersExtension): Line {
  return { text: sortStage(ext).solved, voice: stageClip(ext, "sort", "solved") };
}

/* ---------------------------------------------------------- verdict */

/** Question 1 right: the stage's confirmation, the same clip for every item. */
export function callRight(ext: ExplorersExtension): Line {
  return { text: verdictStage(ext).right, voice: stageClip(ext, "verdict", "yes") };
}
/** Question 1 wrong: this item's nudge back to the rule. */
export function callWrong(ext: ExplorersExtension, item: VerdictItem): Line {
  return { text: item.hint, voice: stageClip(ext, "verdict", `${item.id}-no`) };
}
/** Question 2: why this reason is right or wrong. `i` is its place in the content. */
export function callReason(ext: ExplorersExtension, item: VerdictItem, i: number): Line {
  return { text: item.reasons[i].why, voice: stageClip(ext, "verdict", `${item.id}-${i + 1}`) };
}
export function verdictSolved(ext: ExplorersExtension): Line {
  return { text: verdictStage(ext).solved, voice: stageClip(ext, "verdict", "solved") };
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

/* ---------------------------------------------------------- the screen's own line */

/** The clip a screen opens with: the briefing, a stage's instruction, the
 *  debrief question being asked, or the closing line. A finished extension
 *  reopened on its summary opens silent (UAT 2026-12-29: the closing line
 *  played again on every visit), so the closing line is said once, as the
 *  run ends. Null means no clip. */
export function screenClip(ext: ExplorersExtension, phase: "brief" | "s1" | "s2" | "s3" | "reflect" | "done", reflectIdx: number, reopened: boolean): string | null {
  if (phase === "brief") return ext.briefing.voice;
  if (phase === "done") return reopened ? null : ext.debrief.voice;
  if (phase === "reflect") return questionLine(ext, reflectIdx).voice;
  return ext.stages[Number(phase.slice(1)) - 1]?.voice ?? null;
}

/* ---------------------------------------------------------- every line */

/** Every feedback line and debrief question WREN can say, keyed by clip.
 *  The intros and closing line are not here: they live on the content. */
export function feedbackLines(ext: ExplorersExtension): Line[] {
  const out: Line[] = [];
  for (const stage of ext.stages) {
    if (stage.kind === "inbox") {
      for (const m of stage.messages) {
        out.push(inboxRight(ext, m));
        for (const r of [{ feelingWrong: true, verdictWrong: true }, { feelingWrong: true, verdictWrong: false }, { feelingWrong: false, verdictWrong: true }]) out.push(inboxWrong(ext, m, r));
      }
      out.push(inboxSolved(ext));
    }
    if (stage.kind === "forensics") {
      for (const it of stage.items) {
        out.push(verdictRight(ext, it), verdictWrong(ext, it));
        it.reasons.forEach((_, i) => out.push(reasonLine(ext, it, i)));
      }
      out.push(forensicsSolved(ext));
    }
    if (stage.kind === "response") {
      stage.steps.forEach((st, s) => st.options.forEach((_, i) => out.push(responseLine(ext, s, i))));
      out.push(responseSolved(ext));
    }
    if (stage.kind === "spot") {
      stage.docs.forEach((d, di) => {
        for (const l of d.lines) out.push(spotLine(ext, l));
        out.push(spotDocDoneLine(ext, di));
      });
    }
    if (stage.kind === "sort") {
      for (const it of stage.items) out.push(sortRight(ext, it), sortWrong(ext, it));
      out.push(sortSolved(ext));
    }
    if (stage.kind === "verdict") {
      out.push(callRight(ext));
      for (const it of stage.items) {
        out.push(callWrong(ext, it));
        it.reasons.forEach((_, i) => out.push(callReason(ext, it, i)));
      }
      out.push(verdictSolved(ext));
    }
  }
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
