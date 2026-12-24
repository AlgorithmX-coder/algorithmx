/* A Teams meeting on the practice computer: the screen before you go in,
 * your camera and microphone, sharing, the hand, the panels, and the other
 * people in the call, who talk (shown as live captions), ask Jordan to do
 * things, wait, react to what Jordan actually did, and nudge kindly when
 * nothing happens.
 *
 * The people follow a script: a list of cues for each part of the meeting.
 * A cue is a line someone says; a cue with `ask` waits for Jordan. The
 * script's position is plain data in the meeting state, timed in real
 * milliseconds (not the lesson clock), so a page reload carries on where
 * it was. Pure: no React, no DOM, no clock. Unit-tested in meeting.test.ts. */

export type Want =
  /** Jordan says a line out loud (the Talk button), with the microphone on.
   *  With `weaker`, Jordan chooses between answers: a weaker one is said,
   *  gets its `reply` from the asker, and the ask waits for the stronger.
   *  `more`: other weaker answers, each with its own reply. `at`: where the
   *  stronger answer sits among them all on screen (talkOptions). */
  | { kind: "speak"; line: string; weaker?: { line: string; reply: string; at?: number; more?: { line: string; reply: string }[] } }
  /** Jordan turns the microphone on or off. */
  | { kind: "mic"; on: boolean }
  /** Jordan shares a window whose title includes `match`. */
  | { kind: "share"; match: string; app: string }
  | { kind: "stopShare" }
  | { kind: "hand" }
  | { kind: "leave" }
  /** Jordan types in the meeting chat (any of the words, when given). */
  | { kind: "chat"; any?: string[] }
  | { kind: "people" };

export interface Cue {
  /** The speaker's address. */
  who: string;
  text: string;
  /** Typed into the meeting chat rather than said. */
  chat?: boolean;
  /** How long the line shows before the next (ms). Worked out from its length if left out. */
  ms?: number;
  ask?: {
    id: string;
    want: Want;
    /** Said once, if nothing has happened after `nudgeAfter` ms. */
    nudge: string;
    nudgeAfter?: number;
    /** Who says the nudge (the asker if left out). */
    nudgeWho?: string;
  };
}

export interface MeetingScript {
  id: string;
  /** Who is in the call besides Jordan, by address, organiser first. */
  people: string[];
  organiser: string;
  parts: Record<string, Cue[]>;
  /** Said when Jordan does something wrong, once per kind and ask. */
  wrong: {
    screen: { who: string; text: string };
    window: { who: string; text: string };
    leftEarly?: { who: string; text: string };
  };
}

export interface Said {
  who: string;
  text: string;
  /** Real ms. */
  at: number;
  chat?: boolean;
  /** A nudge or a reaction to a mistake, not part of the script. */
  aside?: boolean;
}

export interface Share {
  kind: "screen" | "window";
  windowId?: string;
  title: string;
  /** "excel", "outlook", "teams"... */
  app?: string;
  sound: boolean;
}

export interface MeetingRun {
  eventId: string;
  title: string;
  /** The script id (teams/scripts.ts), when the meeting has one. */
  script?: string;
  stage: "prejoin" | "in" | "left";
  /** Another organisation's meeting: Jordan joins as a guest and types a name first. */
  guest?: boolean;
  pre: { camera: boolean; mic: boolean; audio: "computer" | "phone" | "room" | "none"; bg: "none" | "blur" | "office" | "plain"; name?: string };
  camera: boolean;
  mic: boolean;
  bg: "none" | "blur" | "office" | "plain";
  hand: boolean;
  share: Share | null;
  captions: boolean;
  view: "gallery" | "speaker";
  panel: "chat" | "people" | null;
  /** The share tray is open. */
  tray: boolean;
  /** Joined at (real ms), and the lesson-clock time of joining. */
  joinedAt?: number;
  joinedClock?: number;
  part: string;
  cue: number;
  /** When the current cue began (real ms); -1: not yet said. */
  cueAt: number;
  /** The current cue's line has been said. */
  entered: boolean;
  nudged: boolean;
  /** Mistake reactions already said, by key ("share-screen:share-rota"). */
  reacted: string[];
  /** Everything said, oldest first (the transcript). */
  said: Said[];
  /** Messages typed in the meeting chat (yours and theirs). */
  chat: { id: string; from: string; text: string; at: number }[];
  /** Jordan pressed Talk while muted: the "Your microphone is muted" note (real ms). */
  mutedTalkAt?: number;
  /** Jordan is talking (real ms, for the ring on your own tile). */
  talkingAt?: number;
  /** Floating reactions (transient). */
  reactions: { id: string; kind: string; by: string; at: number }[];
  /** Left before the organiser finished. */
  leftEarly?: boolean;
  nextId: number;
}

export function newRun(eventId: string, title: string, script?: string, guest?: boolean): MeetingRun {
  return {
    eventId,
    title,
    script,
    stage: "prejoin",
    ...(guest ? { guest: true } : {}),
    // Teams starts with the camera off and the microphone on.
    pre: { camera: false, mic: true, audio: "computer", bg: "none", ...(guest ? { name: "" } : {}) },
    camera: false,
    mic: true,
    bg: "none",
    hand: false,
    share: null,
    captions: true,
    view: "gallery",
    panel: null,
    tray: false,
    part: "",
    cue: 0,
    cueAt: -1,
    entered: false,
    nudged: false,
    reacted: [],
    said: [],
    chat: [],
    reactions: [],
    nextId: 1,
  };
}

/** How long a line stays up: long enough to read at a gentle pace. */
export const lineMs = (c: Cue) => c.ms ?? Math.min(9000, 2600 + c.text.length * 45);
export const NUDGE_AFTER = 25_000;

const cueOf = (run: MeetingRun, scripts: Record<string, MeetingScript>): Cue | undefined => {
  const s = run.script ? scripts[run.script] : undefined;
  return s?.parts[run.part]?.[run.cue];
};

/** The ask Jordan is being waited on for, if any (its line has been said). */
export function currentAsk(run: MeetingRun, scripts: Record<string, MeetingScript>): Cue["ask"] | undefined {
  if (run.stage !== "in") return undefined;
  const c = cueOf(run, scripts);
  return c?.ask && run.entered ? c.ask : undefined;
}

/** The answers on offer for a spoken ask, in the order they show: the
 *  weaker ones in the order written, with the stronger one put in at `at`
 *  (first when not given), so it is not always in the same place. */
export function talkOptions(w: { line: string; weaker?: { line: string; at?: number; more?: { line: string }[] } }): string[] {
  if (!w.weaker) return [w.line];
  const others = [w.weaker.line, ...(w.weaker.more ?? []).map((x) => x.line)];
  const at = Math.max(0, Math.min(w.weaker.at ?? 0, others.length));
  return [...others.slice(0, at), w.line, ...others.slice(at)];
}

/** Is the part finished (every cue said and answered)? */
export function partDone(run: MeetingRun, scripts: Record<string, MeetingScript>): boolean {
  const s = run.script ? scripts[run.script] : undefined;
  if (!s) return true;
  return run.cue >= (s.parts[run.part]?.length ?? 0);
}

/** Already true now, so the ask is met the moment it is made. */
function alreadyMet(run: MeetingRun, w: Want): boolean {
  if (w.kind === "share") return !!run.share && run.share.kind === "window" && run.share.title.toLowerCase().includes(w.match.toLowerCase());
  if (w.kind === "stopShare") return !run.share;
  if (w.kind === "hand") return run.hand;
  if (w.kind === "people") return run.panel === "people";
  if (w.kind === "mic") return run.mic === w.on;
  return false;
}

function say(run: MeetingRun, who: string, text: string, now: number, extra: Partial<Said> = {}): MeetingRun {
  const line: Said = { who, text, at: now, ...extra };
  const r = { ...run, said: [...run.said, line] };
  if (extra.chat) r.chat = [...run.chat, { id: `c${run.nextId}`, from: who, text, at: now }];
  if (extra.chat) r.nextId = run.nextId + 1;
  return r;
}

/** Start (or restart) a part of the script. */
export function startPart(run: MeetingRun, part: string, now: number): MeetingRun {
  return { ...run, part, cue: 0, cueAt: now, entered: false, nudged: false };
}

/** Move the script on to `now`. Lines are said in turn; an ask waits for
 * Jordan and nudges once. Safe to call as often as you like. */
export function tick(run0: MeetingRun, now: number, scripts: Record<string, MeetingScript>): MeetingRun {
  let run = run0;
  if (run.stage !== "in") return run;
  // Floating reactions fade after 3 seconds.
  if (run.reactions.some((x) => now - x.at > 3000)) run = { ...run, reactions: run.reactions.filter((x) => now - x.at <= 3000) };
  for (let guard = 0; guard < 50; guard++) {
    const c = cueOf(run, scripts);
    if (!c) return run;
    if (!run.entered) {
      if (now < run.cueAt) return run;
      run = { ...say(run, c.who, c.text, now, c.chat ? { chat: true } : {}), entered: true, cueAt: now, nudged: false };
      if (c.ask && alreadyMet(run, c.ask.want)) run = advance(run, now);
      continue;
    }
    if (c.ask) {
      const after = c.ask.nudgeAfter ?? NUDGE_AFTER;
      if (!run.nudged && now - run.cueAt >= lineMs(c) + after) run = { ...say(run, c.ask.nudgeWho ?? c.who, c.ask.nudge, now, { aside: true }), nudged: true };
      return run;
    }
    if (now - run.cueAt < lineMs(c)) return run;
    run = advance(run, run.cueAt + lineMs(c));
  }
  return run;
}

function advance(run: MeetingRun, now: number): MeetingRun {
  return { ...run, cue: run.cue + 1, cueAt: now, entered: false, nudged: false };
}

/** Something Jordan did in the call, as the script sees it. */
export type Act =
  | { kind: "speak"; muted: boolean; line?: string }
  | { kind: "mic"; on: boolean }
  | { kind: "share"; share: Share }
  | { kind: "stopShare" }
  | { kind: "hand"; up: boolean }
  | { kind: "leave" }
  | { kind: "chat"; text: string }
  | { kind: "people" };

/** Let the script answer what Jordan did: an ask that is met moves on;
 * sharing the wrong thing gets a kind word from someone in the call. */
export function react(run: MeetingRun, act: Act, now: number, scripts: Record<string, MeetingScript>): MeetingRun {
  const s = run.script ? scripts[run.script] : undefined;
  if (!s || run.stage !== "in") return run;
  const c = cueOf(run, scripts);
  const ask = c?.ask && run.entered ? c.ask : undefined;
  if (act.kind === "share" && ask?.want.kind === "share") {
    const w = ask.want;
    const right = act.share.kind === "window" && act.share.title.toLowerCase().includes(w.match.toLowerCase());
    if (right) return advance(run, now);
    const key = `${act.share.kind}:${ask.id}`;
    if (run.reacted.includes(key)) return run;
    const line = act.share.kind === "screen" ? s.wrong.screen : s.wrong.window;
    return { ...say(run, line.who, line.text, now, { aside: true }), reacted: [...run.reacted, key] };
  }
  if (!ask) return run;
  const w = ask.want;
  const weak = w.kind === "speak" && act.kind === "speak" && !act.muted && w.weaker ? [w.weaker, ...(w.weaker.more ?? [])].find((x) => x.line === act.line) : undefined;
  if (weak) {
    // A weaker answer: said, then the asker asks for more, and waits.
    const r1 = say(run, ME_ADDR, weak.line, now);
    return { ...say(r1, c!.who, weak.reply, now, { aside: true }), cueAt: now, nudged: true };
  }
  const met =
    (w.kind === "speak" && act.kind === "speak" && !act.muted) ||
    (w.kind === "mic" && act.kind === "mic" && act.on === w.on) ||
    (w.kind === "stopShare" && act.kind === "stopShare") ||
    (w.kind === "hand" && act.kind === "hand" && act.up) ||
    (w.kind === "leave" && act.kind === "leave") ||
    (w.kind === "people" && act.kind === "people") ||
    (w.kind === "chat" && act.kind === "chat" && (!w.any?.length || w.any.some((x) => act.text.toLowerCase().includes(x.toLowerCase()))));
  if (!met) return run;
  let r = run;
  // Jordan's own line, and a moment for it before anyone answers.
  if (w.kind === "speak") return advance(say(r, ME_ADDR, w.line, now), now + 3200);
  return advance(r, now);
}

/** Jordan's own address, for Jordan's lines in the transcript. */
export const ME_ADDR = "jordan.miles@northfieldsupplies.example";

/** Did Jordan leave before the meeting's last ask (Leave) was reached? */
export function leavingEarly(run: MeetingRun, scripts: Record<string, MeetingScript>): boolean {
  const s = run.script ? scripts[run.script] : undefined;
  if (!s) return false;
  const cues = s.parts[run.part] ?? [];
  const lastLeave = cues.findIndex((c) => c.ask?.want.kind === "leave");
  return lastLeave >= 0 && run.cue < lastLeave;
}

/** Every line of a part as if it had been said in full (for a meeting the
 * learner skipped: the transcript the actions are written from). */
export function fullTranscript(script: MeetingScript, part: string, at: number): Said[] {
  const out: Said[] = [];
  let t = at;
  for (const c of script.parts[part] ?? []) {
    out.push({ who: c.who, text: c.text, at: t, ...(c.chat ? { chat: true } : {}) });
    t += lineMs(c);
    if (c.ask?.want.kind === "speak") {
      out.push({ who: ME_ADDR, text: c.ask.want.line, at: t });
      t += 3000;
    }
  }
  return out;
}

/** The speaker right now: who said the latest line, while it shows. */
export function speaking(run: MeetingRun, now: number, scripts: Record<string, MeetingScript>): string | null {
  const last = [...run.said].reverse().find((x) => !x.chat);
  if (!last) return null;
  const s = run.script ? scripts[run.script] : undefined;
  const dur = s ? Math.min(7000, 2600 + last.text.length * 45) : 4000;
  return now - last.at < dur ? last.who : null;
}

/** How long a caption stays in the strip after it is said. */
export const CAPTION_MS = 12_000;

/** The captions under the gallery: the last one or two lines said in the
 * past few seconds. While the meeting is waiting on Jordan, the line that
 * asked (or the nudge after it) stays up, so someone who looked away can
 * still read what they are being asked for, rather than an empty strip
 * (UAT 24 Dec). */
export function captionLines(run: MeetingRun, now: number, scripts: Record<string, MeetingScript>): Said[] {
  const lines = run.said.filter((x) => !x.chat).slice(-2);
  const recent = lines.filter((x) => now - x.at < CAPTION_MS);
  if (recent.length || !currentAsk(run, scripts)) return recent;
  return lines.slice(-1);
}
