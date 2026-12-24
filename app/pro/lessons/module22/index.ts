import type { WeekManifest } from "../../learn/types";
import topic1 from "./topic1";
import topic2 from "./topic2";
import topic3 from "./topic3";
import topic4 from "./topic4";
import topic5 from "./topic5";

/* Module 22 - Linux, the defender's command line. The last module of Act 4,
 * numbered 22 so that saved progress on Modules 1 to 21 keeps its numbers.
 * Five topics, each with a real incident and the same hands-on lab: a
 * simulated Linux terminal (learn/LinuxTerminalLab.tsx) with a different
 * practice machine per topic. CompTIA Linux+ basics and the Linux side of
 * Security+. */
const module22: WeekManifest = {
  id: "module-22",
  weekLabel: "Module 22",
  act: "Act 4 - Get hired",
  title: "Linux, the defender's command line",
  intro: "Most of the servers, cloud machines and security tools you will ever touch run Linux, and they are driven by typing rather than clicking. Across five short topics you will find your way around a real-feeling terminal, learn who is allowed to touch what, read a machine's login diary to catch an attack, pick out the program that does not belong, and lock a server's front door. Every topic is taught through a real incident, and every lab is a practice machine in your browser.",
  role: "Linux skills sit underneath almost every hands-on security job: SOC analysts read Linux logs, incident responders investigate Linux servers, and cloud and testing roles assume you are at home in a terminal. This module covers the basics behind CompTIA Linux+ and the Linux questions on Security+.",
  outcomes: [
    "Move around a Linux machine with pwd, ls and cd, and read files with cat, head and tail",
    "Read permissions like -rw-r----- and fix them with chmod, using sudo only when it is needed",
    "Search a login log with grep and pipes to spot a brute-force attack and the one guess that worked",
    "List processes and listening ports, and shut down a suspicious program and an unneeded service",
    "Harden a server: install updates, switch off root and password logins over SSH, and check a download's fingerprint",
  ],
  briefing: {
    introAudio: "/pro/briefings/m22-intro.mp3",
    introBlurb: "A one-minute briefing from your instructor: what this module covers, and why it matters.",
    outroAudio: "/pro/briefings/m22-outro.mp3",
    outroBlurb: "A short recap of what you can now do, and the one idea to carry forward.",
  },
  studyAids: true,
  topics: [topic1, topic2, topic3, topic4, topic5],
};

export default module22;
