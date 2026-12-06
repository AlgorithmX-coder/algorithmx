import { redirect } from "next/navigation";

/**
 * /desk-ready/final/morning - the first version's timed office morning,
 * retired: the final task is now one page, /desk-ready/final, with the
 * morning and its scorecard. Old links land there.
 */
export default function DeskFinalMorningPage() {
  redirect("/desk-ready/final");
}
