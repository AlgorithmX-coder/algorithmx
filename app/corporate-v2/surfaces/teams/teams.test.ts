import { describe, expect, it } from "vitest";
import { previewOf, type TeamsChat } from "./Teams";

const who = { name: "Sam Okoro", address: "sam.okoro@marlowfenwick.example" };

describe("Teams chat list preview", () => {
  it("shows the last message, with You: for the learner's own", () => {
    const c: TeamsChat = { id: "c", who, messages: [{ id: "1", time: "13:30", lines: ["Hi!", "Can you approve it?"] }] };
    expect(previewOf(c)).toBe("Hi! Can you approve it?");
    c.messages.push({ id: "2", mine: true, time: "13:31", lines: ["No, sorry."] });
    expect(previewOf(c)).toBe("You: No, sorry.");
  });
  it("adds a link's label and falls back to a draft, then to a blank", () => {
    const c: TeamsChat = { id: "c", who, messages: [{ id: "1", time: "09:00", lines: ["Here"], link: { label: "the form", href: "https://x.example/f" } }] };
    expect(previewOf(c)).toBe("Here the form");
    const empty: TeamsChat = { id: "e", who, messages: [] };
    expect(previewOf(empty, ["Hello", "there"])).toBe("Draft: Hello there");
    expect(previewOf(empty, [" "])).toBe(" ");
  });
});
