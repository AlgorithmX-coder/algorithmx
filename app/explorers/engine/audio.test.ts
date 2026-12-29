import { beforeAll, describe, expect, it, vi } from "vitest";

/* WREN's shared audio element. A line replaced before its play() started
 * rejects late (a newer line, or React running an effect twice in
 * development); that stale rejection must not unlock the screen while the
 * new line is still loading, or the next tap cuts her off. */

type Pending = { resolve: () => void; reject: (e: Error) => void };
const plays: Pending[] = [];
let lastAudio: FakeAudio | null = null;
class FakeAudio {
  constructor() {
    lastAudio = this; // eslint-disable-line @typescript-eslint/no-this-alias
  }
  src = "";
  volume = 1;
  playbackRate = 1;
  duration = NaN;
  currentTime = 0;
  paused = false;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onloadedmetadata: (() => void) | null = null;
  onplaying: (() => void) | null = null;
  onwaiting: (() => void) | null = null;
  ontimeupdate: (() => void) | null = null;
  play() {
    return new Promise<void>((resolve, reject) => plays.push({ resolve, reject }));
  }
  pause() {
    // a pending play() is interrupted, as in a browser
    const p = plays.at(-1);
    if (p) p.reject(new Error("AbortError"));
  }
}

let audio: typeof import("./audio");
beforeAll(async () => {
  vi.stubGlobal("window", { addEventListener: () => {}, removeEventListener: () => {} });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });
  vi.stubGlobal("Audio", FakeAudio);
  audio = await import("./audio");
});

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("WREN's lock while she talks", () => {
  it("a replaced line's late rejection leaves the new line locked", async () => {
    audio.playWren("/audio/wren/a.mp3", true);
    audio.playWren("/audio/wren/b.mp3", true); // pauses a: a's play() rejects
    await flush();
    expect(audio.isWrenSpeaking()).toBe(true);
  });

  it("a line that is blocked for real still unlocks", async () => {
    audio.playWren("/audio/wren/c.mp3", true);
    plays.at(-1)!.reject(new Error("NotAllowedError"));
    await flush();
    expect(audio.isWrenSpeaking()).toBe(false);
  });

  it("stopping unlocks, and the stopped line's rejection changes nothing after", async () => {
    audio.playWren("/audio/wren/d.mp3", true);
    expect(audio.isWrenSpeaking()).toBe(true);
    audio.stopWren();
    await flush();
    expect(audio.isWrenSpeaking()).toBe(false);
    audio.playWren("/audio/wren/e.mp3", true);
    await flush();
    expect(audio.isWrenSpeaking()).toBe(true);
  });
});

describe("a clip that is slow to start (UAT 2026-12-28)", () => {
  it("stays locked for its whole length from when it really plays, not from when it loaded", async () => {
    vi.useFakeTimers();
    try {
      audio.playWren("/audio/wren/slow.mp3", true);
      // the element is module-private; reach it through the handlers it was given
      const a = lastAudio!;
      a.duration = 9.58;
      a.onloadedmetadata?.(); // metadata at 0s
      vi.advanceTimersByTime(12000); // no sound for 12s (no waiting event either)
      expect(audio.isWrenSpeaking()).toBe(true);
      a.onplaying?.(); // sound starts at 12s
      for (let t = 1; t <= 8; t++) {
        vi.advanceTimersByTime(1000);
        a.currentTime = t;
        a.ontimeupdate?.();
      }
      expect(audio.isWrenSpeaking()).toBe(true); // 8s of a 9.58s clip heard
      vi.advanceTimersByTime(1580);
      a.currentTime = 9.58;
      a.onended?.(); // she finishes
      expect(audio.isWrenSpeaking()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("a clip that stops moving part way waits for it, then unlocks", async () => {
    vi.useFakeTimers();
    try {
      audio.playWren("/audio/wren/stall.mp3", true);
      const a = lastAudio!;
      a.duration = 3.6;
      a.currentTime = 0;
      a.onloadedmetadata?.();
      a.onplaying?.(); // says it is playing, then never moves
      vi.advanceTimersByTime(6000); // longer than the clip: still waiting for her
      expect(audio.isWrenSpeaking()).toBe(true);
      vi.advanceTimersByTime(2500); // the stall allowance has run out
      expect(audio.isWrenSpeaking()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
