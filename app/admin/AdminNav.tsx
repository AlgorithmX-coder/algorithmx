"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { OverviewIcon, SchoolIcon, FirmIcon, IndividualsIcon, AnalyticsIcon } from "./icons";

/* Schools covers everyone who teaches children: schools, and since
   2026-12-04 the youth clubs, home-ed co-ops, online schools and other
   learning groups that had their own Organisations entry. One package, one
   tab; the old /admin/organisations addresses redirect into it.
   Firms is the corporate line: a different product and a different
   learner. Overview is the console's front door. Analytics is the
   business as a whole: sales, sign-ups and traffic to the site. */
export const SECTIONS = [
  { href: "/admin", label: "Overview", section: "overview", Icon: OverviewIcon, exact: true },
  { href: "/admin/schools", label: "Schools", section: "schools", Icon: SchoolIcon, exact: false },
  { href: "/admin/firms", label: "Firms", section: "firms", Icon: FirmIcon, exact: false },
  { href: "/admin/individuals", label: "Individuals", section: "individuals", Icon: IndividualsIcon, exact: false },
  { href: "/admin/analytics", label: "Analytics", section: "analytics", Icon: AnalyticsIcon, exact: false },
] as const;

export function activeSection(pathname: string) {
  return SECTIONS.find((s) => (s.exact ? pathname === s.href : pathname.startsWith(s.href)));
}

export default function AdminNav() {
  const pathname = usePathname();
  const active = activeSection(pathname);
  return (
    <nav className="admin-nav" aria-label="Admin sections">
      <div className="admin-nav-label">Console</div>
      {SECTIONS.map((s, i) => (
        <Link
          key={s.href}
          href={s.href}
          className="admin-nav-item"
          data-section={s.section}
          aria-current={active?.href === s.href ? "page" : undefined}
          title={s.label}
        >
          <s.Icon />
          <span>{s.label}</span>
          <i className="admin-nav-idx" aria-hidden="true">{String(i + 1).padStart(2, "0")}</i>
        </Link>
      ))}
    </nav>
  );
}
