import type { Metadata } from "next";

import WorkplaceDeck from "./WorkplaceDeck";

/**
 * /workplace-skills: the Workplace Skills browse page (owner 2026-12-05).
 *
 * The twin of /cybersecurity. The homepage's Workplace Skills panel says
 * "View streams" and lands here; each card then goes to its own course
 * page (Desk Ready for individuals, /corporate for the three firm courses).
 * Browse, not buy: no prices here, they live on the course pages.
 * All copy and data are static (the homepage's own `workplace` block), so
 * unlike /cybersecurity this page needs no database.
 */
export const metadata: Metadata = {
  title: "Workplace Skills. Email, Spreadsheets, AI and Cyber for Work | AlgorithmX",
  description:
    "Four hands-on workplace courses: everyday computer skills for individuals, plus AI and cyber training for companies. Practised in a pretend office, not watched in videos.",
  alternates: { canonical: "https://algorithmx.io/workplace-skills" },
  openGraph: {
    title: "Workplace Skills | AlgorithmX",
    description: "Four workplace courses. Everyday computer skills, AI at work and cyber awareness.",
    url: "https://algorithmx.io/workplace-skills",
    siteName: "AlgorithmX",
    type: "website",
  },
};

export default function WorkplaceSkillsPage() {
  return <WorkplaceDeck />;
}
