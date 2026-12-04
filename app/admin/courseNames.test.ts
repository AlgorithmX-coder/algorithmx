import { describe, expect, it } from "vitest";
import { displayCourseName } from "./courseNames";
import { COURSE_COLORS, courseColor } from "./courseColors";

describe("displayCourseName", () => {
  it("shows the old product names under their real names", () => {
    expect(displayCourseName("CyberStart")).toBe("Cyber Ops");
    expect(displayCourseName("CyberStart Pro")).toBe("Cyber Pro");
    expect(displayCourseName("Cyber Heroes Academy")).toBe("Cyber Heroes");
  });

  it("ignores case and stray spaces in the stored name", () => {
    expect(displayCourseName(" cyberstart  pro ")).toBe("Cyber Pro");
    expect(displayCourseName("CYBERSTART")).toBe("Cyber Ops");
  });

  it("leaves a name that is already right, or unknown, as it is", () => {
    for (const n of ["Cyber Ops", "Cyber Pro", "Cyber Heroes", "Cyber Explorers", "AI Cleared", "Desk Ready", "Something New"]) {
      expect(displayCourseName(n)).toBe(n);
    }
  });

  it("gives an old name the same colour as the real one", () => {
    expect(courseColor("CyberStart")).toBe(courseColor("Cyber Ops"));
    expect(courseColor("CyberStart Pro")).toBe(courseColor("Cyber Pro"));
    expect(courseColor("Cyber Heroes Academy")).toBe(courseColor("Cyber Heroes"));
    expect(courseColor("CyberStart")).toBe(COURSE_COLORS["Cyber Ops"]);
  });

  it("keeps the colour map keyed by the names staff see, never the old ones", () => {
    for (const name of Object.keys(COURSE_COLORS)) expect(displayCourseName(name)).toBe(name);
  });
});
