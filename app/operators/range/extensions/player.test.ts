import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EXTENSION_MODULES, extensionFor } from "./index";
import { ExtensionPartView } from "./surfaces";
import type { ExtensionDef, ExtensionPart } from "./types";

/* Every part of every extension, drawn as the learner first sees it
 * (UAT sheet 14: the player's own words round the content). */

const draw = (part: ExtensionPart, n = "1 of 2") => renderToStaticMarkup(createElement(ExtensionPartView, { part, n, callsign: "OSPREY", onSolved: () => {} }));
const parts = EXTENSION_MODULES.flatMap((m) => (extensionFor(m) as ExtensionDef).stages.flatMap((s) => s.parts.map((p) => ({ where: `Ops ${m} ${p.id}`, p }))));

describe("the sources above a question", () => {
  it("are counted only when there is more than one to open", () => {
    for (const { where, p } of parts) {
      const docs = "docs" in p ? (p.docs?.length ?? 0) : 0;
      const html = draw(p);
      if (docs > 1) expect(html, where).toContain(`1 of ${docs} sources read · open each one`);
      else expect(html, where).not.toMatch(/sources read|oxt-docs-k/);
    }
  }, 60000);
});

describe("the number on a part", () => {
  it("is on every kind of part, the line-by-line ones included, with its title", () => {
    for (const { where, p } of parts) {
      const html = draw(p);
      expect(html, where).toContain('<span class="n">1 of 2</span>');
      expect(html.match(/<h3>/g), where).toHaveLength(1);
    }
  }, 60000);
});
