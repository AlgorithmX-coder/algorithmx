import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { pickSelection, pillPlace, summariseHighlight, summaryOffered, SUMMARISE_URL, SUMMARY_ALLOWANCE, SUMMARY_FALLBACK, SUMMARY_PREVIEW } from "./summarise";
import { hasAiSummary, NOTES_EMPTY, SUMMARY_HINT, toNoteRow } from "./notes";
import { CreateNote } from "./schemas";
import NotesPanel from "./NotesPanel";
import type { NotesStore } from "./useNotes";

/* "Summarise to notes" in the course player (UAT 12-25): Cyber Awareness
 * Learn screens only; only selected Learn text is ever sent; every failure
 * keeps the highlight as the note. */

describe("where it is offered", () => {
  it("is Cyber Awareness only", () => {
    expect(hasAiSummary("cyber-awareness")).toBe(true);
    expect(hasAiSummary("ai-fluent")).toBe(false);
    expect(hasAiSummary("ai-cleared")).toBe(false);
  });

  it("is on Learn screens only, never Practise, Prove or the result", () => {
    expect(summaryOffered("cyber-awareness", "learn")).toBe(true);
    for (const kind of ["practise", "prove", "result"]) expect(summaryOffered("cyber-awareness", kind)).toBe(false);
    for (const course of ["ai-fluent", "ai-cleared"]) expect(summaryOffered(course, "learn")).toBe(false);
  });
});

describe("pickSelection", () => {
  it("offers a selection of 12 characters or more inside the Learn content", () => {
    expect(pickSelection({ text: "  Pause, then check.  ", inside: true, editable: false })).toBe("Pause, then check.");
    expect(pickSelection({ text: "123456789012", inside: true, editable: false })).toBe("123456789012");
  });
  it("offers nothing shorter", () => {
    expect(pickSelection({ text: "  short one  ", inside: true, editable: false })).toBeNull();
    expect(pickSelection({ text: "12345678901", inside: true, editable: false })).toBeNull();
  });
  it("offers nothing outside the Learn content", () => {
    expect(pickSelection({ text: "Quick reference text from the coach", inside: false, editable: false })).toBeNull();
  });
  it("offers nothing that touches a field the learner types in", () => {
    expect(pickSelection({ text: "Words the learner typed themselves", inside: true, editable: true })).toBeNull();
  });
});

describe("pillPlace", () => {
  const pill = { width: 180, height: 38 };
  it("sits centred above the selection", () => {
    expect(pillPlace({ left: 400, top: 300, width: 200, bottom: 320 }, { width: 1366, height: 650 }, pill)).toEqual({ x: 500, y: 290, below: false });
  });
  it("is kept on screen at the edges of a phone", () => {
    const view = { width: 390, height: 844 };
    expect(pillPlace({ left: 0, top: 300, width: 20, bottom: 320 }, view, pill).x).toBe(8 + 90);
    expect(pillPlace({ left: 370, top: 300, width: 20, bottom: 320 }, view, pill).x).toBe(390 - 8 - 90);
  });
  it("goes below the selection when there is no room above", () => {
    expect(pillPlace({ left: 100, top: 30, width: 100, bottom: 50 }, { width: 1366, height: 650 }, pill)).toEqual({ x: 150, y: 60, below: true });
  });
  it("stays inside the bottom of the screen", () => {
    const at = pillPlace({ left: 100, top: 20, width: 100, bottom: 640 }, { width: 1366, height: 650 }, pill);
    expect(at.below).toBe(true);
    expect(at.y + pill.height).toBeLessThanOrEqual(650 - 8);
  });
});

function streamResponse(parts: string[], status = 200) {
  const enc = new TextEncoder();
  return new Response(
    new ReadableStream<Uint8Array>({
      start(c) {
        for (const p of parts) c.enqueue(enc.encode(p));
        c.close();
      },
    }),
    { status },
  );
}

describe("summariseHighlight", () => {
  const text = "Most cyber attacks   on a business start with a person.";
  const kept = "Most cyber attacks on a business start with a person.";

  it("sends only the title and the highlight to the Cyber Awareness note maker, and streams the note", async () => {
    const fetcher = vi.fn(async () => streamResponse(["- Most attacks ", "start with a person."]));
    const seen: string[] = [];
    const out = await summariseHighlight({ title: "The Human Firewall", text, live: true, fetcher: fetcher as unknown as typeof fetch, onText: (s) => seen.push(s) });
    expect(out).toEqual({ body: "- Most attacks start with a person.", notice: null });
    expect(seen).toEqual(["- Most attacks ", "- Most attacks start with a person."]);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(SUMMARISE_URL);
    expect(SUMMARISE_URL).toBe("/api/cyber-awareness/summarise");
    expect(JSON.parse(init.body as string)).toEqual({ title: "The Human Firewall", text });
  });

  it("caps what it sends", async () => {
    const fetcher = vi.fn(async () => streamResponse(["ok note"]));
    await summariseHighlight({ title: "t".repeat(300), text: "x".repeat(7000), live: true, fetcher: fetcher as unknown as typeof fetch });
    const body = JSON.parse((fetcher.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.title).toHaveLength(200);
    expect(body.text).toHaveLength(6000);
  });

  it("keeps the highlight with a calm word at the daily limit", async () => {
    const fetcher = vi.fn(async () => Response.json({ error: "x" }, { status: 429 }));
    expect(await summariseHighlight({ title: "T", text, live: true, fetcher: fetcher as unknown as typeof fetch })).toEqual({ body: kept, notice: SUMMARY_ALLOWANCE });
  });

  it.each([401, 403, 500])("keeps the highlight on a %s, never a raw error", async (status) => {
    const fetcher = vi.fn(async () => Response.json({ error: "Raw server words" }, { status }));
    const out = await summariseHighlight({ title: "T", text, live: true, fetcher: fetcher as unknown as typeof fetch });
    expect(out).toEqual({ body: kept, notice: SUMMARY_FALLBACK });
  });

  it("keeps the highlight when the network fails or the reply is empty", async () => {
    const failing = vi.fn(async () => {
      throw new Error("offline");
    });
    expect(await summariseHighlight({ title: "T", text, live: true, fetcher: failing as unknown as typeof fetch })).toEqual({ body: kept, notice: SUMMARY_FALLBACK });
    const empty = vi.fn(async () => streamResponse(["  "]));
    expect(await summariseHighlight({ title: "T", text, live: true, fetcher: empty as unknown as typeof fetch })).toEqual({ body: kept, notice: SUMMARY_FALLBACK });
  });

  it("sends nothing in a dev preview", async () => {
    const fetcher = vi.fn();
    expect(await summariseHighlight({ title: "T", text, live: false, fetcher: fetcher as unknown as typeof fetch })).toEqual({ body: kept, notice: SUMMARY_PREVIEW });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("uses no em dashes in anything it says", () => {
    for (const s of [SUMMARY_ALLOWANCE, SUMMARY_FALLBACK, SUMMARY_PREVIEW, SUMMARY_HINT]) expect(s).not.toMatch(/\u2014/);
  });
});

describe("a summary note", () => {
  it("is a note source the notes API accepts and hands back", () => {
    expect(CreateNote.safeParse({ body: "- A note", title: "T", module: 1, source: "summary" }).success).toBe(true);
    const at = new Date("2026-12-25T10:00:00Z");
    expect(toNoteRow({ id: "n", module: 1, title: "T", body: "b", source: "summary", createdAt: at, updatedAt: at }).source).toBe("summary");
    expect(toNoteRow({ id: "n", module: 1, title: "T", body: "b", source: "html", createdAt: at, updatedAt: at }).source).toBeNull();
  });
});

describe("the Notes drawer", () => {
  const store = (notes: NotesStore["notes"]): NotesStore => ({ notes, error: null, load: () => {}, create: async () => ({ note: null, error: null }), update: async () => true, remove: async () => true });
  const panel = (extra: Partial<Parameters<typeof NotesPanel>[0]> = {}, notes: NotesStore["notes"] = []) =>
    renderToStaticMarkup(<NotesPanel store={store(notes)} module={1} moduleTitles={{ 1: "The Human Firewall" }} onSaved={() => {}} {...extra} />);

  it("is as before without the summary props", () => {
    const html = panel();
    expect(html).toContain(NOTES_EMPTY);
    expect(html).not.toContain("fn-hint");
    expect(html).not.toContain("fn-sum");
    expect(html).not.toContain("data-pending");
  });

  it("shows the hint when asked", () => {
    expect(panel({ hint: SUMMARY_HINT })).toContain(SUMMARY_HINT);
  });

  it("shows the note filling in, in place of the empty state", () => {
    const html = panel({ pending: { title: "The Human Firewall", body: "- Most attacks", state: "writing", onRetry: () => {} } });
    expect(html).toContain('data-pending="writing"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("- Most attacks");
    expect(html).not.toContain(NOTES_EMPTY);
  });

  it("keeps a note that did not save, with a way to save it", () => {
    const html = panel({ pending: { title: "T", body: "Kept highlight", state: "unsaved", onRetry: () => {} } });
    expect(html).toContain("Kept highlight");
    expect(html).toContain("Save this note");
  });

  it("labels a saved summary in the list", () => {
    const at = "2026-12-25T10:00:00.000Z";
    expect(panel({}, [{ id: "a", module: 1, title: "T", body: "b", source: "summary", createdAt: at, updatedAt: at }])).toContain("Summarised from a lesson");
  });
});
