import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

/* What the landing's buttons say and where they go, for the three people who
 * see it (owner, 2026-12-07): signed out, signed in without the course, and
 * signed in holding it, who is offered the way into /<slug>/course. */

vi.mock("next/navigation", () => ({
  usePathname: () => "/ai-cleared",
  useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
  useSearchParams: () => new URLSearchParams(),
}));

import CourseLanding from "./CourseLanding";
import { landingModules } from "./landingModules";
import { FIRM_LICENCE_LINE } from "./landingContent";
import { CONSUMER_CHECKOUT_OPEN, TESTER_FREE_ACCESS } from "@/app/lib/launchSwitch";

const SLUGS = ["ai-cleared", "ai-fluent", "cyber-awareness"] as const;
const count = (html: string, needle: string) => html.split(needle).length - 1;

describe.each(SLUGS)("%s landing", (slug) => {
  const modules = landingModules(slug);

  it("offers a stranger the purchase and a sign in, never the course", () => {
    const html = renderToStaticMarkup(<CourseLanding slug={slug} modules={modules} />);
    expect(html).toContain("Purchase for");
    expect(html).toContain(`href="/${slug}/login"`);
    expect(html).toContain(`href="/${slug}/signup"`);
    expect(html).not.toContain("Open the course");
    expect(html).not.toContain(`href="/${slug}/course"`);
    expect(html).not.toContain(FIRM_LICENCE_LINE);
  });

  it("offers someone signed in without the course the purchase and the firm line", () => {
    const html = renderToStaticMarkup(<CourseLanding slug={slug} modules={modules} signedIn />);
    expect(html).toContain("Purchase for");
    expect(html).not.toContain("Open the course");
    expect(html).not.toContain("Already have an account?");
    expect(html).toContain(FIRM_LICENCE_LINE);
    /* The header keeps Sign in and Sign up (owner, 2026-12-09). */
    expect(html).toContain(`href="/${slug}/login"`);
    expect(html).toContain(`href="/${slug}/signup"`);
    /* While the tester period is on and checkout is shut, the course grants
       it, as signing up does; otherwise the buy page. */
    const buy = TESTER_FREE_ACCESS && !CONSUMER_CHECKOUT_OPEN ? `/${slug}/course` : `/purchase/${slug}`;
    expect(html).toContain(`href="${buy}"`);
  });

  it("offers someone holding the course the way in, and nothing to buy", () => {
    const html = renderToStaticMarkup(<CourseLanding slug={slug} modules={modules} signedIn hasCourse />);
    expect(count(html, "Open the course")).toBe(3);
    expect(html).toContain("Your course");
    expect(count(html, `href="/${slug}/course"`)).toBeGreaterThanOrEqual(4);
    expect(html).not.toContain("Purchase");
    expect(html).not.toContain("/purchase/");
    expect(html).not.toContain("Already have an account?");
    expect(html).not.toContain(FIRM_LICENCE_LINE);
    expect(html).not.toContain(`href="/${slug}/login"`);
    expect(html).not.toContain(`href="/${slug}/signup"`);
  });
});
