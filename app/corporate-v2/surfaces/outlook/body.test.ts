import { describe, expect, it } from "vitest";
import { bodyText } from "./bits";

describe("Outlook message body as text", () => {
  it("joins paragraphs and uses a link's or button's label", () => {
    expect(bodyText(["Please review.", { label: "Review document", href: "https://x.example/r", style: "button" }, "Thanks"])).toBe("Please review. Review document Thanks");
    expect(bodyText([])).toBe("");
  });
});
