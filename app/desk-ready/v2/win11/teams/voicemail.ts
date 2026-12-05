/* The desk phone in Teams, pure parts: voicemails and call history a step
 * needs, what the transcript shows at a point in playback, and when a
 * voicemail counts as heard. There is no sound: the transcript is the
 * message. No React here. Unit-tested. */

import type { CallRecord, PhoneLine, TeamsState, Voicemail } from "./tmState";

/** "0:07" for 7 seconds. */
export function clockOf(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The transcript lines showing at a point in playback (seconds). */
export function linesAt(vm: Voicemail, pos: number): Voicemail["lines"] {
  if (pos >= vm.seconds) return vm.lines;
  return vm.lines.filter((l) => l.at <= pos);
}

/** Playback has reached the end: every line has shown. */
export const reachedEnd = (vm: Voicemail, pos: number) => pos >= vm.seconds;

/** Move playback on by `dt` seconds, stopping at the end. */
export function advance(vm: Voicemail, pos: number, dt: number): { pos: number; ended: boolean } {
  const next = Math.min(vm.seconds, Math.max(0, pos + dt));
  return { pos: next, ended: next >= vm.seconds };
}

/** Voicemails not yet played to the end. */
export const unheard = (t: TeamsState) => (t.voicemails ?? []).filter((v) => !v.heard).length;

/** Newest first. */
export const voicemailsOf = (t: TeamsState) => [...(t.voicemails ?? [])].sort((a, b) => b.at - a.at);
export const callsOf = (t: TeamsState) => [...(t.calls ?? [])].sort((a, b) => b.at - a.at);

const copyVm = (v: Voicemail): Voicemail => ({ ...v, lines: v.lines.map((l) => ({ ...l })) });

/** A step's voicemails, added when missing (one already there stays as it is). */
export function addVoicemails(t: TeamsState, need: Voicemail[] | undefined): TeamsState {
  const have = t.voicemails ?? [];
  const add = (need ?? []).filter((v) => !have.some((x) => x.id === v.id));
  return add.length ? { ...t, voicemails: [...have, ...add.map(copyVm)] } : t;
}

/** "Put this step back": the step's voicemails as they were, unheard. */
export function putBackVoicemails(t: TeamsState, need: Voicemail[] | undefined): TeamsState {
  if (!need?.length) return t;
  const ids = new Set(need.map((v) => v.id));
  return { ...t, voicemails: [...(t.voicemails ?? []).filter((v) => !ids.has(v.id)), ...need.map((v) => ({ ...copyVm(v), heard: false }))] };
}

/** Calls in the History, added when missing. */
export function addCalls(t: TeamsState, need: CallRecord[] | undefined): TeamsState {
  const have = t.calls ?? [];
  const add = (need ?? []).filter((c) => !have.some((x) => x.id === c.id));
  return add.length ? { ...t, calls: [...have, ...add.map((c) => ({ ...c }))] } : t;
}

/** Mark one heard. */
export function markHeard(t: TeamsState, id: string): TeamsState {
  const v = t.voicemails?.find((x) => x.id === id);
  if (!v || v.heard) return t;
  return { ...t, voicemails: t.voicemails!.map((x) => (x.id === id ? { ...x, heard: true } : x)) };
}

/** A voicemail's length, as Teams shows it: "0:24". */
export const lengthOf = (v: Voicemail) => clockOf(v.seconds);

/* ---------- calls out: numbers that answer ---------- */

/** Only the digits of a phone number, so "01632 960 552" and "01632960552" match. */
export const digitsOf = (n: string) => n.replace(/\D/g, "");

/** The line a number reaches, if anyone the practice knows answers it. */
export function lineFor(t: TeamsState, number: string): PhoneLine | undefined {
  const d = digitsOf(number);
  return d ? (t.lines ?? []).find((l) => digitsOf(l.number) === d) : undefined;
}

/** What has been said by a point in the call (seconds). */
export function saidAt(line: PhoneLine, pos: number): PhoneLine["lines"] {
  if (pos >= line.seconds) return line.lines;
  return line.lines.filter((l) => l.at <= pos);
}

/** A step's lines, added or brought up to date (by id). */
export function addLines(t: TeamsState, need: PhoneLine[] | undefined): TeamsState {
  if (!need?.length) return t;
  const ids = new Set(need.map((l) => l.id));
  return { ...t, lines: [...(t.lines ?? []).filter((l) => !ids.has(l.id)), ...need.map((l) => ({ ...l, lines: l.lines.map((x) => ({ ...x })) }))] };
}
