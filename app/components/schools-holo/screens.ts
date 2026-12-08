import type { Course } from "./courses";
import type { Shot } from "@/app/schools/productData";

/* The real screens behind each step of "See the learning platform, not a
 * brochure", per course (owner 2026-12-07: every step shows the most
 * futuristic real screen from the course; no invented designs). Files live at
 * /schools/<img>.webp (1000w) and /schools/<img>@2x.webp (2000w). A step with
 * no entry for a course falls back to the built-in preview for that tab. */

export type StepId = "learn" | "play" | "prove" | "progress" | "teacher";

const TEACHER_CAPTION =
  "A class page in the school portal. Put the link on the board, or pupils type the class code and tap their three pictures.";

export const SCREENS: Record<Course, Partial<Record<StepId, Shot>>> = {
  heroes: {
    learn: { img: "sch-heroes-learn", caption: "Week 9, The One Real Shop. The narrator talks the pupil through each clue, and every clue they tap powers up the lesson." },
    play: { img: "sch-heroes-play", caption: "The Delivery Dock, Week 9. Read each parcel's label, then shelve it or send it back." },
    prove: { img: "sch-heroes-prove", caption: "The Hacker Raccoon's quiz showdown. Every answer is explained, right or wrong." },
    progress: { img: "sch-heroes-progress", caption: "The pupil's own dashboard: rank ladder, weeks done, badges earned and what comes next." },
    teacher: { img: "sch-heroes-teacher", caption: TEACHER_CAPTION },
  },
  explorers: {
    learn: { img: "sch-explorers-learn", caption: "Case 6, on the in-game phone. WREN lays out the levers a scammer pulls: hurry, scarcity, authority and liking." },
    play: { img: "sch-explorers-play", caption: "Case 2, the evidence board. Pin every message that belongs to the scam, then put the trail in order." },
    prove: { img: "sch-explorers-prove", caption: "Case 10's boss, mid-fight. A cloned voice is on the line as Mum, and the pupil has to stay calm and verify." },
    progress: { img: "sch-explorers-progress", caption: "The mission board: rank, cases closed, XP, and every case stamped as it is solved." },
    teacher: { img: "sch-explorers-teacher", caption: TEACHER_CAPTION },
  },
  ops: {
    learn: { img: "sch-ops-learn", caption: "Module 13, Social Engineering Defence. A field feature and a briefing from the handler before the work starts." },
    play: { img: "sch-ops-play", caption: "The sealed cyber range. Send a real request, see another driver's record come back, then learn the fix." },
    prove: { img: "sch-ops-prove", caption: "Flag captured. Every attack ends with a debrief on how to defend against it." },
    progress: { img: "sch-ops-progress", caption: "The operator portfolio: rank, reputation and every finding filed, ready to show a teacher." },
  },
  pro: {
    learn: { img: "sch-pro-learn", caption: "Module 14, triaging a real honeypot capture. Students filter genuine attack logs in a security console and work out what the attacker did." },
    play: { img: "sch-pro-play", caption: "Module 22, a Linux terminal in the browser. Students rank attacker addresses from a real login log, one command at a time." },
    prove: { img: "sch-pro-prove", caption: "Test me: ten questions drawn from the topics a student has finished, each answer explained." },
    progress: { img: "sch-pro-progress", caption: "The course hub: a readiness meter across all 106 topics, and the next module ready to continue." },
  },
};
