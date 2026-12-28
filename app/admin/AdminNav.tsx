"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { OverviewIcon, EnquiriesIcon, SchoolIcon, FirmIcon, IndividualsIcon, AnalyticsIcon, ProblemsIcon } from "./icons";

/* Schools covers everyone who teaches children: schools, and since
   2026-12-04 the youth clubs, home-ed co-ops, online schools and other
   learning groups that had their own Organisations entry. One package, one
   tab; the old /admin/organisations addresses redirect into it.
   Firms is the corporate line: a different product and a different
   learner. Overview is the console's front door. Analytics is the
   business as a whole: sales, sign-ups and traffic to the site. Problems
   is what learners reported from a course screen; its red number is the
   reports nobody has looked at yet. Enquiries (2026-12-28) is everyone
   who asked to buy and is not an individual, schools and companies in one
   list; its red number is the ones nobody has ticked off. */
export const SECTIONS = [
  { href: "/admin", label: "Overview", section: "overview", Icon: OverviewIcon, exact: true },
  { href: "/admin/enquiries", label: "Enquiries", section: "enquiries", Icon: EnquiriesIcon, exact: false },
  { href: "/admin/schools", label: "Schools", section: "schools", Icon: SchoolIcon, exact: false },
  { href: "/admin/firms", label: "Firms", section: "firms", Icon: FirmIcon, exact: false },
  { href: "/admin/individuals", label: "Individuals", section: "individuals", Icon: IndividualsIcon, exact: false },
  { href: "/admin/analytics", label: "Analytics", section: "analytics", Icon: AnalyticsIcon, exact: false },
  { href: "/admin/problems", label: "Problems", section: "problems", Icon: ProblemsIcon, exact: false },
] as const;

export function activeSection(pathname: string) {
  return SECTIONS.find((s) => (s.exact ? pathname === s.href : pathname.startsWith(s.href)));
}

/** "9+" past nine, so the badge stays a small round mark. */
export function badgeText(n: number): string {
  return n > 9 ? "9+" : String(n);
}

export default function AdminNav({ counts = {} }: { counts?: Partial<Record<(typeof SECTIONS)[number]["section"], number>> }) {
  const pathname = usePathname();
  const active = activeSection(pathname);
  return (
    <nav className="admin-nav" aria-label="Admin sections">
      <div className="admin-nav-label">Console</div>
      {SECTIONS.map((s, i) => {
        const n = counts[s.section] ?? 0;
        return (
          <Link
            key={s.href}
            href={s.href}
            className="admin-nav-item"
            data-section={s.section}
            aria-current={active?.href === s.href ? "page" : undefined}
            title={n > 0 ? `${s.label}: ${n} new` : s.label}
          >
            <s.Icon />
            <span>{s.label}</span>
            {n > 0 && (
              <b className="admin-nav-count">
                {badgeText(n)}
                <em className="ad-sr"> new</em>
              </b>
            )}
            <i className="admin-nav-idx" aria-hidden="true">{String(i + 1).padStart(2, "0")}</i>
          </Link>
        );
      })}
    </nav>
  );
}
