import type { TourStep } from "@/app/components/guided-tour/GuidedTour";
import type { SchoolWords } from "../words";

/* The school portal's first-visit tour of /schools/classes, in the order a
 * new teacher needs it: their places, making a class, how children get in,
 * adding the children, then seeing how they are getting on.
 *
 * A new teacher usually has no class yet, so every step that points at a
 * class card also names the part of the make-a-class panel that says the
 * same thing; the first one on screen is used. Words come from words.ts, so a
 * youth organisation reads groups and young people. */
/** Whether the tour starts by itself: only for an adult whose page has no
 *  class at all yet, live or last year's. Everyone else is never interrupted
 *  and has "Show me around" instead. Decided on the server from the lists the
 *  page has already loaded. */
export function classesTourAutoStarts(liveClasses: number, archivedClasses: number): boolean {
  return liveClasses === 0 && archivedClasses === 0;
}

export function classesTour(w: SchoolWords): TourStep[] {
  return [
    {
      target: [".sp-licence"],
      title: "Your places",
      body: `A place is one ${w.person} on one course. This shows how many your ${w.noun} has used and how many are left.`,
    },
    {
      target: [".sp .share form.sharerow > button[type='submit']"],
      title: `Make a ${w.group}`,
      body: `Type a name, pick its course, then press Make the ${w.group}. Each ${w.group} gets its own code.`,
    },
    {
      target: [".sp-card:not([data-ended]) .win .code", ".sp .share .foot"],
      title: `${w.Group} code and login cards`,
      body: `${w.people.charAt(0).toUpperCase()}${w.people.slice(1)} sign in with the ${w.group} code, pick their name and tap their picture password. You can print a login card for each one.`,
    },
    {
      target: [".sp-card[data-empty] .sp-pill", ".sp-card:not([data-ended]) .sp-pill", ".sp .share .sharelede"],
      title: `Add your ${w.people}`,
      body: `Open a ${w.group} and paste in your register, one name per line. Each ${w.person} you add uses one place.`,
    },
    {
      target: [".sp-card:not([data-ended]) .cname", ".sp-nav-a[aria-current='page']"],
      title: "See how they are getting on",
      body: `Open a ${w.group} any time to see who has signed in and how far each ${w.person} has got. Each ${w.group} has a report you can print.`,
    },
  ];
}
