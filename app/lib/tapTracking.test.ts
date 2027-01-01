import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countsTaps, describeTap, onTap, tapArea, tapDestination, tapLabel, tappable, type TapElement, type TapNode } from "./tapTracking";

/* A few plain objects shaped like the slice of the DOM the code reads. */
type Kid = string | TapElement;
function h(tagName: string, attrs: Record<string, string> = {}, ...kids: Kid[]): TapElement {
  const el: TapElement = {
    nodeType: 1,
    nodeValue: null,
    tagName: tagName.toUpperCase(),
    id: attrs.id ?? "",
    parentElement: null,
    childNodes: [],
    getAttribute: (n) => attrs[n] ?? null,
  };
  el.childNodes = kids.map((k): TapNode => {
    if (typeof k === "string") return { nodeType: 3, nodeValue: k, childNodes: [] };
    k.parentElement = el;
    return k;
  });
  return el;
}

const HOME = "https://algorithmx.io/";

describe("countsTaps", () => {
  it("counts the public marketing pages and the buy pages", () => {
    for (const p of ["/", "/cyberheroes", "/cyberheroes/", "/ops", "/schools", "/corporate/buy", "/purchase/cyber-pro"]) {
      expect(countsTaps(p), p).toBe(true);
    }
  });

  it("never counts courses, portals, admin or sign-in pages", () => {
    for (const p of [
      "/lesson/3", "/cyberhq", "/explorers", "/operators/play/1", "/pro/module01", "/pro/course", "/ai-cleared/course",
      "/ai-cleared/m/2", "/desk-ready/m1", "/schools/overview", "/schools/classes/abc", "/schools/login", "/cyberheroes/signup",
      "/cyberheroes/login", "/login", "/signup", "/dashboard", "/admin", "/admin/schools", "/admin-login", "/cyber-secured",
      "/purchase", "/purchase/cyber-pro/extra", "/c/ABCD-EFG",
    ]) {
      expect(countsTaps(p), p).toBe(false);
    }
  });
});

describe("tappable", () => {
  it("finds the nearest link, button or role=button", () => {
    const icon = h("path");
    const link = h("a", { href: "/pro" }, h("svg", {}, icon));
    expect(tappable(icon)).toBe(link);
    const b = h("button");
    expect(tappable(b)).toBe(b);
    const r = h("div", { role: "button" });
    expect(tappable(r)).toBe(r);
  });

  it("ignores everything else", () => {
    const p = h("p", {}, "words");
    h("main", {}, p);
    expect(tappable(p)).toBeNull();
    expect(tappable(h("a"))).toBeNull();
    expect(tappable(h("input"))).toBeNull();
    expect(tappable(null)).toBeNull();
  });
});

describe("tapLabel", () => {
  it("prefers data-track, then aria-label, then the words", () => {
    expect(tapLabel(h("a", { "data-track": "card:cyber-pro", "aria-label": "Cyber Pro" }, "See it"))).toBe("card:cyber-pro");
    expect(tapLabel(h("a", { "aria-label": "Cyber Pro" }, "See it"))).toBe("Cyber Pro");
    expect(tapLabel(h("a", {}, "  See\n  ", h("b", {}, "it")))).toBe("See it");
  });

  it("skips decoration and form fields, and uses a picture's alt text", () => {
    expect(tapLabel(h("a", {}, "Buy", h("span", { "aria-hidden": "true" }, "→")))).toBe("Buy");
    expect(tapLabel(h("button", {}, "Go", h("textarea", {}, "typed words")))).toBe("Go");
    expect(tapLabel(h("a", {}, h("img", { alt: "AlgorithmX" })))).toBe("AlgorithmX");
    expect(tapLabel(h("button"))).toBe("(no label)");
  });

  it("cuts to 50 characters and never sends an email address", () => {
    expect(tapLabel(h("button", {}, "x".repeat(200)))).toHaveLength(50);
    expect(tapLabel(h("button", {}, "Signed in as sam@example.com"))).toBe("Signed in as (email)");
  });
});

describe("tapDestination", () => {
  const to = (href: string, here = HOME) => tapDestination(h("a", { href }), here);

  it("sends the route only", () => {
    expect(to("/cyberheroes")).toBe("/cyberheroes");
    expect(to("/cyberheroes/signup?callbackUrl=%2Fpurchase%2Fcyber-heroes")).toBe("/cyberheroes/signup");
    expect(to("/corporate#enquiry")).toBe("/corporate");
    expect(to("https://algorithmx.co.uk/schools/join/k9m8n7b6v5c4x3z2")).toBe("/schools/join/invite");
  });

  it("sends a same-page anchor as the anchor", () => {
    expect(to("#subjects")).toBe("#subjects");
    expect(to("/schools#enquiry", "https://algorithmx.io/schools?utm_source=x")).toBe("#enquiry");
    expect(to("#")).toBe("/");
  });

  it("sends another site as its hostname, and mail links as mailto", () => {
    expect(to("https://www.futuredotnow.uk/report?id=1")).toBe("www.futuredotnow.uk");
    expect(to("mailto:someone@example.com")).toBe("mailto");
  });

  it("sends (button) for a button and survives a broken link", () => {
    expect(tapDestination(h("button"), HOME)).toBe("(button)");
    expect(to("http://[broken")).toBe("(link)");
  });
});

describe("tapArea", () => {
  const inside = (...wrap: [string, Record<string, string>?][]) => {
    const link = h("a", { href: "/" });
    wrap.reduceRight<TapElement>((kid, [t, a]) => h(t, a, kid), link);
    return tapArea(link);
  };

  it("uses the nearest data-track-area first", () => {
    expect(inside(["section", { id: "subjects", "data-track-area": "courses" }], ["nav"])).toBe("courses");
  });

  it("falls back to nav, footer, the section id, then page", () => {
    expect(inside(["header"])).toBe("nav");
    expect(inside(["nav"])).toBe("nav");
    expect(inside(["footer"], ["nav"])).toBe("footer");
    expect(inside(["section", { id: "price" }], ["section"])).toBe("price");
    expect(inside(["section", { id: "learn" }], ["article"], ["header"])).toBe("learn");
    expect(inside(["main"])).toBe("page");
  });
});

describe("describeTap", () => {
  it("describes a course card on the homepage", () => {
    const link = h("a", { href: "/cyberheroes", "data-track": "card:cyber-heroes" });
    h("div", { "data-track-area": "courses" }, link);
    expect(describeTap(link, `${HOME}?utm_source=x`)).toEqual({ label: "card:cyber-heroes", to: "/cyberheroes", area: "courses", page: "/" });
  });

  it("is null off the allowlist, off a link, and for a broken address", () => {
    const link = h("a", { href: "/" }, "Home");
    expect(describeTap(link, "https://algorithmx.io/lesson/3")).toBeNull();
    expect(describeTap(h("p"), HOME)).toBeNull();
    expect(describeTap(link, "not an address")).toBeNull();
  });

  it("leaves out a choice made inside a form but counts its submit button", () => {
    const choice = h("button", { type: "button" }, "Primary");
    const send = h("button", { type: "submit" }, "Send enquiry");
    h("form", {}, choice, send);
    expect(describeTap(choice, "https://algorithmx.io/schools")).toBeNull();
    expect(describeTap(send, "https://algorithmx.io/schools")?.label).toBe("Send enquiry");
  });
});

describe("onTap", () => {
  const g = globalThis as unknown as { window?: { plausible?: unknown; location: { href: string } } };
  const link = h("a", { href: "/pro" }, "Cyber Pro");
  beforeEach(() => void (g.window = { plausible: vi.fn(), location: { href: HOME } }));
  afterEach(() => void delete g.window);

  it("sends one Tap event with the grouped page address", () => {
    onTap({ target: link, isTrusted: true });
    expect(g.window!.plausible).toHaveBeenCalledTimes(1);
    expect(g.window!.plausible).toHaveBeenCalledWith("Tap", {
      props: { label: "Cyber Pro", to: "/pro", area: "page", page: "/" },
      url: HOME,
    });
  });

  it("sends nothing off the allowlist or for a scripted click", () => {
    onTap({ target: link, isTrusted: false });
    g.window!.location.href = "https://algorithmx.io/admin/schools";
    onTap({ target: link, isTrusted: true });
    expect(g.window!.plausible).not.toHaveBeenCalled();
  });

  it("never throws", () => {
    expect(() => onTap({ target: null })).not.toThrow();
    expect(() => onTap({ target: {} })).not.toThrow();
    g.window!.plausible = () => {
      throw new Error("boom");
    };
    expect(() => onTap({ target: link })).not.toThrow();
    delete g.window;
    expect(() => onTap({ target: link })).not.toThrow();
  });
});
