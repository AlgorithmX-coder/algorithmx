import { redirect } from "next/navigation";

/**
 * /desk-ready/final/scorecard - the first version's scorecard page,
 * retired: the scorecard is now shown on /desk-ready/final when the
 * morning is finished (and kept there). Old links land there.
 */
export default function DeskFinalScorecardPage() {
  redirect("/desk-ready/final");
}
