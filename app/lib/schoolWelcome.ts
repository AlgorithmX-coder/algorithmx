import type { LearnerOrgKind } from "@prisma/client";
import { schoolMail, SCHOOLS_EMAIL, type MailShot } from "./schoolMail";

/**
 * The three welcome emails a school's staff get, and the one guide they share.
 *
 * Owner, 2026-12-29: every teacher has their own children and makes their own
 * class, so every teacher has to learn the whole setup from their first
 * email, not only the lead. And "add screenshots, just to make it easier for
 * them to recognise". So:
 *
 *   leadWelcome     the lead, when the school is set up (an invite link)
 *   teacherWelcome  a teacher who has just joined by the school's teacher
 *                   link (already signed in, so no join link), or one the
 *                   lead invited by email (`joinLink` set: set up first)
 *
 * The lead and the teacher are told the same steps in the same words, so the
 * two can never disagree about how the children sign in.
 *
 * The pictures are of a school's screens, which say "class" and "pupils", so
 * an organisation (a club with groups and leaders) gets the words without
 * them rather than pictures that use somebody else's vocabulary.
 *
 * Every value that came from a person is escaped here.
 */

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

/** The customer's own vocabulary. A school has classes, children and
 *  teachers; a club has groups, young people and leaders. */
function words(kind: LearnerOrgKind | undefined) {
  const org = kind === "ORGANISATION";
  return {
    org,
    group: org ? "group" : "class",
    Group: org ? "Group" : "Class",
    groups: org ? "groups" : "classes",
    people: org ? "young people" : "children",
    person: org ? "young person" : "child",
    staff: org ? "leader" : "teacher",
    staffs: org ? "leaders" : "teachers",
    noun: org ? "organisation" : "school",
    eyebrow: org ? "For organisations" : "For schools",
  };
}

type Words = ReturnType<typeof words>;
type Section = { title: string; rows: string[]; shots?: MailShot[] };

const a = (href: string) => `<a href="${href}" style="color:#075464;font-weight:600;word-break:break-all">${href}</a>`;
const mailto = `<a href="mailto:${SCHOOLS_EMAIL}" style="color:#0a7085">${SCHOOLS_EMAIL}</a>`;

/** The screens, as a teacher sees them. Files live in public/schools/email/. */
export const SHOTS = {
  teacherLink: { file: "lead-teacher-link", alt: "The Add teachers with one link box on the overview page, with a Copy link button", caption: "On your overview page: copy this link and send it to your teachers." },
  makeClass: { file: "make-class", alt: "The Make your first class panel: a class name, the course, and a Make the class button", caption: "Your classes page: name the class, pick its course, press Make the class." },
  addPupils: { file: "add-pupils", alt: "The Add pupils box with a register pasted in and an Add 12 pupils button", caption: "Paste the register. It shows you the names to check, and how many places are left." },
  loginCards: { file: "login-cards", alt: "Two printed login cards, each with a child's name, the class address and the class code", caption: "Login cards: ten to a sheet, one for each child." },
  gettingIn: { file: "class-getting-in", alt: "The Getting in panel on the class page, with the class address and class code", caption: "The class page: put this address on the board, or the children type the code." },
  childName: { file: "child-names", alt: "What a child sees first: the class list, tap your name", caption: "What the children see, step 1: they tap their name." },
  childPictures: { file: "child-pictures", alt: "Choose three pictures: twelve pictures to pick from", caption: "Step 2: they tap their three pictures. The first time, they choose them here." },
  teacherPack: { file: "class-teacher-pack", alt: "The Teacher pack panel on the class page, with Open the pack and Resource pack buttons", caption: "The teacher pack sits on the class page." },
  classRows: { file: "class-rows", alt: "The class list: each child's weeks, when they last worked, and a Reset pictures button", caption: "Your class at a glance: each child's weeks, and Reset pictures if someone forgets theirs." },
  report: { file: "report", alt: "The printable class report: weeks finished and last worked for every child", caption: "Report: one page for the whole class, ready to print." },
} satisfies Record<string, MailShot>;

function signInRows(w: Words): string[] {
  return [
    `Each login card has the ${w.person}'s name, the address of their ${w.group} and the ${w.group} code. You can also put the address on the board: it is on the ${w.group} page under <b>Getting in</b>.`,
    `They go to the address, <b>tap their name</b>, then <b>tap their three pictures</b>, in the same order each time. No email and no password.`,
    `The very first time, each ${w.person} chooses their own three pictures, so there is nothing for you to set up. After that, the pictures are their secret.`,
    `Forgotten them? Press <b>Reset pictures</b> next to their name on the ${w.group} page and they choose new ones next time.`,
  ];
}

function lessonRows(w: Words): string[] {
  return [
    `Each lesson is built to fit a one-hour slot. The ${w.people} work through it on their own screens, at their own pace.`,
    `Where a lesson has a <b>teacher pack</b>, it is on the ${w.group} page: a lesson plan for the hour and, for Cyber Heroes, a <b>resource pack</b> of worksheets and a group game for extra time. Print them or open them on the board.`,
    `${w.people.charAt(0).toUpperCase()}${w.people.slice(1)} who finish a week early are offered an optional extension. The ${w.group} page shows who has done one.`,
  ];
}

/** Pictures for a school; words only for an organisation (see the header). */
function withShots(w: Words, sections: Section[]): Section[] {
  return w.org ? sections.map((s) => ({ title: s.title, rows: s.rows })) : sections;
}

/** The plain-text twin of a guide, for clients that do not draw HTML. */
function plainGuide(sections: Section[]): string {
  const plain = (html: string) =>
    html.replace(/<a [^>]*>([^<]*)<\/a>/g, "$1").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  return sections.map((g) => `${plain(g.title).toUpperCase()}\n${g.rows.map((r) => `- ${plain(r)}`).join("\n")}`).join("\n\n");
}

export interface MailParts {
  subject: string;
  html: string;
  text: string;
}

/**
 * The lead's welcome: the whole picture first (you set up, each teacher makes
 * their own class), then the lead's own ten minutes, then what every teacher
 * does, so the lead knows what their colleagues are being told.
 *
 * On a trial it says so and names no number of places: a trial's places
 * were a figure nobody had agreed to buy.
 */
export function leadWelcome(args: { schoolName: string; kind?: LearnerOrgKind; seats: number; trialDays?: number | null; link: string; origin: string }): MailParts {
  const w = words(args.kind);
  const school = esc(args.schoolName);
  const u = (path: string) => `${args.origin}${path}`;
  const onTrial = Boolean(args.trialDays && args.trialDays > 0);
  const standing = onTrial
    ? `You are on a ${args.trialDays}-day trial, so everything is open and nothing is charged.`
    : `Your licence covers ${args.seats} ${w.org ? "place" : "pupil place"}${args.seats === 1 ? "" : "s"}.`;

  const guide = withShots(w, [
    {
      title: "How it works, in one minute",
      rows: [
        `<b>You set up the ${w.noun}.</b> You create your account and send your ${w.staffs} one link.`,
        `<b>Each ${w.staff} sets up their own ${w.group}.</b> They make the ${w.group}, choose its course and add their own ${w.people}. You do not need to add everyone yourself.`,
        `<b>Everyone shares one pool of places.</b> One place is one ${w.person} on one course, and every ${w.staff} can see how many are left.`,
        `<b>Each ${w.person} gets a login card</b> and signs in with three pictures. No email addresses and no passwords for ${w.people}.`,
      ],
    },
    {
      title: "1. You, the lead: your first ten minutes",
      rows: [
        `Press <b>Set up my account</b> above and create your account with this email address and a password of your choice.`,
        `Go to your overview page, ${a(u("/schools/overview"))}. Under "Who has access" you will find <b>Add ${w.staffs} with one link</b>. Press <b>Copy link</b>.`,
        `Send that link to every ${w.staff} who will use AlgorithmX. That is all you need to do to get them started.`,
        `If you run a ${w.group} yourself, make it from your ${w.groups} page in the same way as everyone else.`,
      ],
      shots: [SHOTS.teacherLink],
    },
    {
      title: `2. What each ${w.staff} does`,
      rows: [
        `They open your link and create their own account. They get their own welcome email with these same steps, so you do not need to explain anything.`,
        `On their ${w.groups} page they type a ${w.group} name, choose its course and press <b>Make the ${w.group}</b>.`,
        `They open the ${w.group} and paste in their register, one ${w.person} per line. Each ${w.person} uses one place from the ${w.noun}'s pool.`,
        `They press <b>Print login cards</b>: one card for each ${w.person}.`,
      ],
      shots: [SHOTS.makeClass, SHOTS.loginCards],
    },
    { title: `3. How the ${w.people} sign in`, rows: signInRows(w), shots: [SHOTS.childName, SHOTS.childPictures] },
    { title: "4. Running a lesson", rows: lessonRows(w), shots: [SHOTS.teacherPack] },
    {
      title: "5. Keeping an eye on things",
      rows: [
        `Your overview page shows how many places are used and left, which ${w.groups} used them, and everyone who has access.`,
        `Each ${w.group} page has a <b>Report</b> showing how far every ${w.person} has got.`,
        `A ${w.staff} leaving? A ${w.group} can be handed to a colleague from its page, with the ${w.people} and their work kept exactly as they are. You can remove anyone from the overview page.`,
        `If your ${w.staff} link ends up somewhere it should not, press <b>Make a new link</b> on the overview page and the old one stops working.`,
      ],
      shots: [SHOTS.report],
    },
    {
      title: "6. Signing in again",
      rows: [`You and your ${w.staffs}: ${a(u("/schools/login"))} with your email and password.`, `Forgotten password: ${a(u("/schools/forgot-password"))}`],
    },
  ]);

  const headline = `${school} is ready for AlgorithmX.`;
  const html = schoolMail({
    eyebrow: w.eyebrow,
    headline,
    body: [
      `You are the lead for ${school}. ${standing}`,
      `Here is the whole picture: <b>you set up the ${w.noun}, then each ${w.staff} sets up their own ${w.group} and adds their own ${w.people}.</b> This email has everything you need, step by step${w.org ? "" : ", with pictures of each screen"}.`,
    ],
    button: "Set up my account",
    link: args.link,
    guide,
    after: `Need more places, or stuck on anything? Reply to this email, or write to ${mailto}.`,
  });
  const text = `${args.schoolName} is ready for AlgorithmX.\n\nYou are the lead for ${args.schoolName}. ${standing}\n\nYou set up the ${w.noun}, then each ${w.staff} sets up their own ${w.group} and adds their own ${w.people}.\n\nSet up your account: ${args.link}\n\n${plainGuide(guide)}\n\nNeed more places, or stuck on anything? Write to ${SCHOOLS_EMAIL}.\n`;
  return { subject: `Your AlgorithmX account for ${args.schoolName}`, html, text };
}

/**
 * A teacher's welcome. With `joinLink` it is the lead's email invite (set up
 * your account first); without, the teacher has just joined by the school's
 * teacher link and is signed in already, so the button opens their classes.
 */
export function teacherWelcome(args: { schoolName: string; kind?: LearnerOrgKind; origin: string; joinLink?: string | null }): MailParts {
  const w = words(args.kind);
  const school = esc(args.schoolName);
  const u = (path: string) => `${args.origin}${path}`;
  const invited = Boolean(args.joinLink);

  const guide = withShots(w, [
    {
      title: `1. Make your ${w.group}: about ten minutes`,
      rows: [
        ...(invited ? [`Press <b>Set up my account</b> above and create your account with this email address and a password of your choice.`] : []),
        `On your ${w.groups} page, ${a(u("/schools/classes"))}, type a name for your ${w.group}, choose its course and press <b>Make the ${w.group}</b>. The first time, a short tour shows you around. <b>Show me around</b> plays it again.`,
        `Open the ${w.group} and paste in your register, one ${w.person} per line. Check the names it shows you, then add them.`,
        `Each ${w.person} uses one place from ${school}'s shared pool. The box shows how many places are left. If they run out, ask whoever holds the licence at ${school}.`,
        `Press <b>Print login cards</b> on the ${w.group} page: one card for each ${w.person}.`,
      ],
      shots: [SHOTS.makeClass, SHOTS.addPupils, SHOTS.loginCards],
    },
    { title: `2. How the ${w.people} sign in`, rows: signInRows(w), shots: [SHOTS.gettingIn, SHOTS.childName, SHOTS.childPictures] },
    { title: "3. Running a lesson", rows: lessonRows(w), shots: [SHOTS.teacherPack] },
    {
      title: "4. Seeing how they are getting on",
      rows: [
        `Open your ${w.group} any time to see who has signed in, which week each ${w.person} is on and when they last worked.`,
        `Press <b>Report</b> on the ${w.group} page for a report you can print.`,
      ],
      shots: [SHOTS.classRows, SHOTS.report],
    },
    {
      title: "5. Good to know",
      rows: [
        `Handing a ${w.group} over? You can pass it to a colleague from its page. The ${w.people}, their work and the ${w.group} code stay exactly as they are.`,
        `A colleague wants to join? Ask whoever holds the licence at ${school} to send them the ${w.staff} link.`,
        `Signing in again: ${a(u("/schools/login"))} with your email and password. Forgotten it? ${a(u("/schools/forgot-password"))}`,
      ],
    },
  ]);

  const headline = invited ? `You have been added to AlgorithmX at ${school}.` : `Welcome to AlgorithmX at ${school}.`;
  const pictures = w.org ? "" : ", with pictures of each screen";
  const link = invited ? (args.joinLink as string) : u("/schools/classes");
  const html = schoolMail({
    eyebrow: w.eyebrow,
    headline,
    body: [
      invited ? `Set up your account from the button below.` : `You are set up as a ${w.staff} at ${school}.`,
      `<b>You make your own ${w.group} and add your own ${w.people}.</b> It takes about ten minutes, and this email walks you through it${pictures}.`,
    ],
    button: invited ? "Set up my account" : `Go to my ${w.groups}`,
    link,
    guide,
    after: invited
      ? `This invite was sent by whoever holds the licence at ${school}. Stuck on anything? Write to ${mailto}.`
      : `Stuck on anything? Reply to this email, or write to ${mailto}.`,
  });
  const plainHead = invited ? `You have been added to AlgorithmX at ${args.schoolName}.` : `Welcome to AlgorithmX at ${args.schoolName}.`;
  const text = `${plainHead}\n\nYou make your own ${w.group} and add your own ${w.people}.\n\n${invited ? "Set up your account" : `Go to your ${w.groups}`}: ${link}\n\n${plainGuide(guide)}\n\nStuck on anything? Write to ${SCHOOLS_EMAIL}.\n`;
  const subject = invited ? `You have been added to AlgorithmX at ${args.schoolName}` : `Welcome to AlgorithmX at ${args.schoolName}: how to set up your ${w.group}`;
  return { subject, html, text };
}
