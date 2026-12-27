import { beforeAll, describe, expect, it, vi } from "vitest";

/* WREN's shared audio element. A line replaced before its play() started
 * rejects late (a newer line, or React running an effect twice in
 * development); that stale rejection must not unlock the screen while the
 * new line is still loading, or the next tap cuts her off. */

type Pending = { resolve: () => void; reject: (e: Error) => void };
const plays: Pending[] = [];
class FakeAudio {
  src = "";
  volume = 1;
  playbackRate = 1;
  duration = NaN;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onloadedmetadata: (() => void) | null = null;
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
