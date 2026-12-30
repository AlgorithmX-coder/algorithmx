/* The /cyberexplorers copy for the "Field Unit" page (landing lab round 9,
 * r9-explorers.html, owner 27 Nov: "push it live"). This is the live copy,
 * shortened in the design; the strings are the design's. No em-dashes, no
 * emoji. The Children's Code lines and the NCSC badge are left out on
 * purpose (owner ruling: that claim waits until it is true).
 *
 * The price and the Enrol target come from the consumer catalogue so this
 * page can never disagree with checkout. The footer strings are the live
 * footer's, unchanged (#1154). */

import { consumerCourse, enrolHref, formatPence } from "@/app/lib/consumerCatalogue";

const PENCE = consumerCourse("cyberexplorers")?.pence ?? 9900;
/** "£99", from the catalogue. */
export const PRICE = formatPence(PENCE);
/** "99", the figure for the big price (the £ is set as a superscript). */
export const PRICE_FIGURE = PRICE.replace(/^£/, "");
/** Every Enrol button: sign-up until checkout opens, then the buy page. */
export const ENROL = enrolHref("cyberexplorers");
export const LOGIN = "/cyberexplorers/login";

export const CX = {
  nav: {
    home: { href: "/", ariaLabel: "Cyber Explorers by AlgorithmX, home" },
    /* the live lockup's stacked byline (the logo never changes) */
    bylineBy: "BY",
    bylineBrand: "ALGORITHMX",
    links: [
      { label: "The course", href: "#course" },
      { label: "For parents", href: "#parents" },
      { label: "Log in", href: LOGIN },
    ],
    enrol: `Enrol for ${PRICE}`,
  },

  /* the "Case board" hero (owner approved, Dec 2026): chips, headline, lead,
     two buttons, the YLEA chip; the film on the right in the dark screen */
  hero: {
    chips: { live: "Recruiting now", rest: ["Ages 10 to 13", "20 missions, about an hour each"] },
    h1: "Raise a",
    h1Em: "cyber-smart kid",
    lead: "Cyber Explorers teaches 10 to 13s to outsmart scams, deepfakes and hackers.",
    primary: `Enrol now for ${PRICE}`,
    secondary: { label: "Meet the six hackers", href: "#crew" },
    screen: { title: "arc@secure: the film", duration: "1:16", net: "ARC secure net", play: "Play the trailer", sound: "Play with sound", mute: "Mute" },
    video: {
      src: "/explorers/trailer-cyberexplorers.mp4",
      poster: "/explorers/trailer-poster.jpg",
      ariaLabel: "Cyber Explorers recruitment trailer",
    },
  },

  /* the scrolling band under the hero: what a child can do by the end */
  skills: {
    label: "What your child learns to do",
    items: ["Spot a fake message", "Catch a deepfake", "Build a password that holds", "Say no to pressure", "Check the source", "Share less, on purpose"],
  },

  /* the six hackers, one card each, then the finale bar */
  crew: {
    id: "crew",
    tagline: "Who your child is up against",
    h2: "Six hackers,",
    h2Em: "and your child unmasks every one",
    sub: "Each one is a real internet threat in a story costume.",
    filePrefix: "File",
    missionPrefix: "Mission",
    villains: [
      { id: "phantom-hook", name: "Phantom Hook", c: "#ff8a3d", real: "Phishing", learn: "Spot a fake message in seconds, and check who really sent it before clicking.", missions: [1, 5] },
      { id: "mimic", name: "Mimic", c: "#a96bff", real: "Deepfakes", learn: "Tell a faked face, voice or website from the real one, and know how to check.", missions: [7, 10, 15] },
      { id: "skeleton-key", name: "Skeleton Key", c: "#22c471", real: "Password attacks", learn: "Build passwords that hold, and lock accounts with a second step.", missions: [3, 11, 13] },
      { id: "siren", name: "Siren", c: "#ff5fb8", real: "Pressure tricks", learn: "Notice when someone is pushing them to say yes, and feel fine saying no.", missions: [2, 6, 9] },
      { id: "ghostwriter", name: "Ghostwriter", c: "#6cc4ff", real: "AI-written scams", learn: "Stop trusting a message just because it is well written. Check the source instead.", missions: [8, 14, 17] },
      { id: "packrat", name: "Packrat", c: "#ffb938", real: "Oversharing", learn: "Decide what to share and what to keep, and clean up what is already out there.", missions: [4, 12, 16] },
    ],
    finale: { a: "Then missions 18 to 20: ", b: "the whole crew at once.", c: " The Recruiter, Static Rising and the finale, Signal Zero." },
  },

  demo: {
    tagline: "The change you'll see",
    h2: "Same kid,",
    h2Em: "different reflexes",
    evidence: "Evidence 01",
    instruction: "Tap the 3 tells",
    sender: "GameHub Rewards",
    fakeButton: "Verify my account",
    before: { label: "Before", quote: `"It said my account would be deleted in 24 hours, so I clicked it and typed my password."` },
    after: { label: "After 20 missions", quote: `"Real companies don't rush you. And that's not even their domain. Screenshotted, reported, blocked."` },
    show: "Show me the tells",
    reset: "Reset",
    note: "This is how a 12-year-old practises it, every week.",
  },

  /* what your child gets: Alex as the recruit file, beside four items.
     The last item shows the YLEA seal in place of an icon. */
  course: {
    id: "course",
    tagline: "What your child gets",
    h2: "They don't just learn it,",
    h2Em: "they get recruited",
    sub: "Twenty story missions with a mentor in their ear, and a certificate at the end.",
    recruit: {
      img: "/explorers/alex-recruit-v2.webp",
      alt: "Alex, the Cyber Explorers recruit",
      tag: "RECRUIT FILE",
      name: "ALEX",
      caption: "Alex learned it in Cyber Explorers. Your child is next.",
    },
    items: [
      { icon: "M12 3v4 M12 17v4 M3 12h4 M17 12h4 M12 8a4 4 0 100 8 4 4 0 000-8z", t: "20 story missions", p: "One complete case a week, 45 to 60 minutes, save and resume." },
      { icon: "M3 10v4 M7 7v10 M11 4v16 M15 8v8 M19 10v4", t: "A mentor in their ear", p: "WREN, their handler, talks them through every mission." },
      { icon: "M4 20V10 M10 20V4 M16 20v-7 M3 20h18", t: "Progress you can check", p: "Clearance ranks and quiz records, visible any time." },
      { icon: "seal", t: "Accredited certificate", p: "Finish all 20 missions and earn a Cyber Explorers certificate, accredited by Youth Learning Excellence Accreditation." },
    ],
  },

  parents: {
    id: "parents",
    tagline: "What you get as a parent",
    h2: "Visibility, safety, and",
    h2Em: "a kid who talks about it",
    pledges: [
      { icon: "M12 2l8 3v6c0 5-3.5 8-8 11-4.5-3-8-6-8-11V5z", t: "Defence-first, by design", p: "They counter attacks. They never write or send one." },
      { icon: "M6 5h4v14H6z M14 5h4v14h-4z", t: "Sessions end on purpose", p: `No autoplay, no "one more", no countdown pressure.` },
      { icon: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 100 6 3 3 0 000-6z", t: "Evidence you can see", p: "Real records of what your child can do, not minutes watched." },
    ],
  },

  faq: {
    tagline: "Questions",
    h2: "Questions, answered",
    items: [
      { q: "Is Cyber Explorers right for my child's age?", a: "It's built for ages 10 to 13, the years kids get their first phone, first accounts and first group chats. The tone is a professional field unit that takes them seriously: no cartoons, no baby-talk, no horror." },
      { q: "Is this teaching my kid to hack?", a: "It's teaching your kid to think like the person who stops the hack. Explorers analyse, anticipate and counter attacks; they never create them." },
      { q: "How much time does it take?", a: "One mission a week, 45 to 60 minutes, with save-and-resume at any point. The course is 20 missions across four clearance blocks." },
      { q: "My kid says they already know about scams", a: `Most kids can recite "don't click suspicious links". Very few can tell you why gamehub.support-verify.net isn't GameHub. Explorers teaches the mechanism, not the slogan.` },
      { q: "What if my child loses interest?", a: "Every mission is a complete case with a real ending: no cliffhanger traps, no daily-streak guilt. A child who takes a break picks up exactly where they left off." },
    ],
  },

  price: {
    once: "Once, with lifetime access",
    h2: "One price, lifetime access",
    bullets: [
      "All 20 missions, every incident, the full dossier archive",
      "An accredited certificate when they finish",
      "Every future update to the course",
      "No subscription, no in-app purchases, ever",
      "Any modern browser, nothing to install",
    ],
    primary: `Enrol now for ${PRICE}`,
    login: "Already enrolled? Log in",
  },

  /* The live footer, word for word (#1154); only its look changes. */
  footer: {
    copyrightPrefix: "© ",
    copyrightSuffix: " ALGORITHMX, CYBER EXPLORERS",
    legal: "AlgorithmX Limited. Company 17266946, registered in England and Wales. Registered office: 301b Uppingham Road, Leicester LE5 4DG.",
    ariaLabel: "Footer",
    links: [
      { label: "PRIVACY", href: "/privacy" },
      { label: "TERMS", href: "/terms" },
      { label: "CONTACT", href: "mailto:support@algorithmx.co.uk" },
    ],
  },

  motion: { pause: "Pause motion", play: "Play motion" },
} as const;
