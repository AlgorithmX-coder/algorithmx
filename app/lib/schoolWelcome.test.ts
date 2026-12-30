import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SHOTS, leadWelcome, teacherWelcome } from "./schoolWelcome";

const origin = "https://algorithmx.io";
const lead = (over: Partial<Parameters<typeof leadWelcome>[0]> = {}) =>
  leadWelcome({ schoolName: "Oakfield Primary", seats: 120, link: `${origin}/schools/join/tok-1`, origin, ...over });
const imgs = (html: string) => [...html.matchAll(/schools\/email\/([a-z-]+)\.png/g)].map((m) => m[1]);

describe("every picture the emails use", () => {
  it("is a real file on the site", () => {
    for (const s of Object.values(SHOTS)) {
      expect(existsSync(join(process.cwd(), "public", "schools", "email", `${s.file}.png`)), s.file).toBe(true);
    }
  });
});

describe("the logo on the letterhead", () => {
  const html = lead().html;

  it("is the transparent dark-ground picture, a real file at twice its shown size", () => {
    expect(html).toContain('<img src="https://algorithmx.io/schools/email-lockup-dark.png" width="212" height="52" alt="CYBER SCHOOL by AlgorithmX"');
    expect(html).not.toContain("email-lockup.png");
    const png = readFileSync(join(process.cwd(), "public", "schools", "email-lockup-dark.png"));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([424, 104]);
    expect(png[25], "PNG colour type 6 = has transparency").toBe(6);
  });

  it("stands on the dark band, with light text if pictures are blocked", () => {
    const band = html.match(/<td bgcolor="#0b1020" style="([^"]*)"><a href="https:[/][/]algorithmx[.]io[/]schools" style="([^"]*)"><img /);
    expect(band?.[1]).toContain("background:#0b1020");
    expect(band?.[2]).toContain("color:#eaf1ff");
  });

  it("keeps the old picture for emails already sent", () => {
    expect(existsSync(join(process.cwd(), "public", "schools", "email-lockup.png"))).toBe(true);
  });
});

describe("the lead's welcome", () => {
  it("opens with the whole picture: the lead sets up, each teacher makes their own class", () => {
    const m = lead();
    expect(m.subject).toBe("Your AlgorithmX account for Oakfield Primary");
    expect(m.html).toContain("Oakfield Primary is ready for AlgorithmX.");
    expect(m.html).toContain("each teacher sets up their own class and adds their own children");
    expect(m.html).toContain("Your licence covers 120 pupil places.");
    expect(m.html).toContain(`${origin}/schools/join/tok-1`);
  });

  it("names the box as the overview page does", () => {
    expect(lead().html).toContain("Add teachers with one link");
    expect(lead().html).not.toContain("Your staff link");
  });

  it("shows the screens, served from the live site", () => {
    const shown = imgs(lead().html);
    expect(shown).toEqual(["lead-teacher-link", "make-class", "login-cards", "child-names", "child-pictures", "class-teacher-pack", "report"]);
    expect(lead().html).toContain('src="https://algorithmx.io/schools/email/make-class.png"');
  });

  it("on a trial says so and names no number of places", () => {
    const m = lead({ trialDays: 1, seats: 30 });
    expect(m.html).toContain("1-day trial");
    expect(m.html).not.toMatch(/30 (pupil )?place/);
  });

  it("speaks a club's language and shows no school screens to an organisation", () => {
    const m = lead({ kind: "ORGANISATION" });
    expect(m.html).toContain("each leader sets up their own group and adds their own young people");
    expect(m.html).toContain("Add leaders with one link");
    expect(imgs(m.html)).toEqual([]);
  });

  it("escapes the school's name", () => {
    expect(lead({ schoolName: "St <Mary's>" }).html).toContain("St &lt;Mary&#39;s&gt;");
  });

  it("has a plain-text twin with every address in full", () => {
    const t = lead().text;
    expect(t).toContain(`${origin}/schools/join/tok-1`);
    expect(t).toContain(`${origin}/schools/overview`);
    expect(t).toContain("HOW IT WORKS, IN ONE MINUTE");
    expect(t).not.toMatch(/<[a-z]/);
  });
});

describe("a teacher's welcome", () => {
  it("after joining by the teacher link: opens their classes, no set-up step", () => {
    const m = teacherWelcome({ schoolName: "Oakfield Primary", origin });
    expect(m.subject).toContain("Welcome to AlgorithmX at Oakfield Primary");
    expect(m.html).toContain("Go to my classes");
    expect(m.html).toContain(`href="${origin}/schools/classes"`);
    expect(m.html).not.toContain("Set up my account");
    expect(m.html).toContain("You make your own class and add your own children.");
  });

  it("invited by email: sets up the account first", () => {
    const m = teacherWelcome({ schoolName: "Oakfield Primary", origin, joinLink: `${origin}/schools/join/tok-2` });
    expect(m.subject).toBe("You have been added to AlgorithmX at Oakfield Primary");
    expect(m.html).toContain("Set up my account");
    expect(m.html).toContain(`${origin}/schools/join/tok-2`);
  });

  it("walks through every screen a teacher needs", () => {
    expect(imgs(teacherWelcome({ schoolName: "Oakfield Primary", origin }).html)).toEqual([
      "make-class", "add-pupils", "login-cards", "class-getting-in", "child-names", "child-pictures", "class-teacher-pack", "class-rows", "report",
    ]);
  });

  it("tells the teacher places are shared and pictures go in order", () => {
    const h = teacherWelcome({ schoolName: "Oakfield Primary", origin }).html;
    expect(h).toContain("shared pool");
    expect(h).toContain("in the same order each time");
    expect(h).toContain("Reset pictures");
  });
});

describe("owner copy rules", () => {
  it("no em-dashes in any of the three", () => {
    for (const m of [lead(), teacherWelcome({ schoolName: "X", origin }), teacherWelcome({ schoolName: "X", origin, joinLink: "j" })]) {
      expect(m.html + m.text).not.toContain("\u2014");
    }
  });
});
