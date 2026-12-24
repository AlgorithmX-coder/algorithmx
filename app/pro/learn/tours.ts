import type { TourStep } from "./GuidedTour";

/* The two first-visit tours of Cyber Pro: the course home (/pro/course) and
 * the inside of a topic. Each step points at a real part of the screen. */

/* The course home tour: one card per real part of the screen. */
export const HOME_TOUR: TourStep[] = [
  { target: [".hb6-ready"], title: "Your readiness", body: "This bar fills as you finish topics across the whole course. It is saved to your account, so it is the same on any device." },
  { target: [".hb6-next .hb6-cta"], title: "Carry on from here", body: "This button always takes you to the module to do next. A module you left part-way offers to carry on from where you stopped." },
  { target: [".hb6-actnav"], title: "Four acts, every module", body: "The course runs in four acts. Choose an act to jump to its modules, then open any module you like." },
  { target: [".hb6-row a[href='/pro/testme']"], title: "Test me", body: "A quick self-test on the topics you have finished. Use it whenever you want to check what has stuck." },
  { target: [".hb6-console"], title: "Your certificate", body: "Finish every module and your certificate appears in this panel, ready to download." },
];

/* The first-visit tour inside a topic, shown the first time a learner reaches
 * Learn (where every part it points at is on screen). */
export const TOPIC_TOUR: TourStep[] = [
  { target: [".pro-rail .pro-toc", ".pro-contents-btn"], title: "Contents", body: "Contents lists every topic in this module. Open any of them, or go back to a stage you have already reached." },
  { target: [".pro-rail .pro-toc-stages", ".pro-topbar"], title: "Four stages", body: "Each topic has four stages. Learn and See are theory: the idea, then a real case. Try and Check are interactive: hands on, then prove it." },
  { target: [".pro-dock"], title: "Notes and Test me", body: "Highlight any passage and choose Summarise to notes to keep it. Test me gives you a quick self-check on this module at any time." },
  { target: ["a.pro-home"], title: "Course home", body: "Leave whenever you like. Your place is saved, so you come back to the same stage." },
];
