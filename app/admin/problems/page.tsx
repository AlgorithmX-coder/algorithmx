import { staffPage } from "@/app/lib/staffPage";
import { ProblemsIcon } from "../icons";
import { Kpis } from "../bits";
import { listProblems, REPEAT_WINDOW_DAYS } from "./problemsData";
import ProblemsTable from "./ProblemsTable";

/* /admin/problems: what learners reported with "Report a problem" on a
 * course screen, newest first, with the account it came from and the
 * screen it was on. Staff set where they have got to and keep a note;
 * the red number on the nav is the reports still marked New. Filters and
 * the detail panel live in ProblemsTable.tsx; styling in ../admin.css.
 * The email to support links here with ?id= to open one report. */
export const dynamic = "force-dynamic";

export default async function AdminProblemsPage({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) {
  if (!(await staffPage())) return null;
  const [rows, sp] = await Promise.all([listProblems(), searchParams]);
  const openId = typeof sp.id === "string" ? sp.id : null;

  const fresh = rows.filter((r) => r.status === "NEW").length;
  const looking = rows.filter((r) => r.status === "LOOKING").length;
  const weekAgo = Date.now() - 7 * 86_400_000;
  const thisWeek = rows.filter((r) => new Date(r.createdAt).getTime() >= weekAgo).length;
  const repeated = new Set(rows.filter((r) => r.sameScreen > 1).map((r) => `${r.course}|${r.place}`)).size;

  return (
    <div className="ad-page" data-section="problems">
      <header className="ad-head ad-head-split">
        <span className="ad-eyebrow problems"><ProblemsIcon /> Problems</span>
        <h1 className="ad-h1"><span className="ad-h1-num">{fresh}</span> new problem{fresh === 1 ? "" : "s"}</h1>
        <Kpis
          items={[
            { label: "New", value: fresh, sub: "nobody has looked yet" },
            { label: "Looking into it", value: looking, sub: "being worked on" },
            { label: "This week", value: thisWeek, sub: "reports in 7 days" },
            { label: "Screens with repeats", value: repeated, sub: `2 or more in ${REPEAT_WINDOW_DAYS} days` },
          ]}
        />
        <p className="ad-callout">
          Learners send these from the screen they are on. Each one says the course, the screen, what went wrong and who sent it. Children&rsquo;s courses only offer the five choices, so there is never a typed note from a child.
        </p>
      </header>

      <ProblemsTable rows={rows} openId={openId} />
    </div>
  );
}
