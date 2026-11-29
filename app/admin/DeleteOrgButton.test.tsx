import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import DeleteOrgButton, { DeleteOrgView, nameMatches } from "./DeleteOrgButton";

const NAME = "Oakwood Primary";
const base = { orgId: "org_1", name: NAME, noun: "school", backTo: "/admin/schools", pupils: 48, classes: 2 };
const noop = () => {};

/* The confirm step, as the stateful button draws it after "Delete" is
   pressed with `typed` in the box. No DOM in this repo's vitest, so the
   stateless view is rendered directly. */
const confirm = (typed: string) =>
  renderToStaticMarkup(
    <DeleteOrgView
      name={NAME} noun="school" closed pupils={48} classes={2}
      open typed={typed} busy={false} err={null}
      onOpen={noop} onType={noop} onDelete={noop} onCancel={noop}
    />,
  );

/** The opening tag of the danger button whose text is "Delete this school". */
const deleteTag = (html: string) => {
  const m = html.match(/<button[^>]*ad-btn-danger[^>]*>(?=Delete this school<)/);
  expect(m, "delete button present").not.toBeNull();
  return m![0];
};

describe("DeleteOrgButton", () => {
  it("shows a greyed button and the reason while access is still open", () => {
    const html = renderToStaticMarkup(<DeleteOrgButton {...base} closed={false} />);
    const tag = deleteTag(html);
    expect(tag).toContain('aria-disabled="true"');
    expect(tag).toContain('class="ad-btn ad-btn-danger"');
    expect(html).toContain("Revoke access first. Deleting is a second, separate step, so nobody does it by mistake.");
    /* The reason is tied to the button for screen readers. */
    const described = tag.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(described).toBeTruthy();
    expect(html).toContain(`id="${described}"`);
  });

  it("shows a working button once access is closed", () => {
    const html = renderToStaticMarkup(<DeleteOrgButton {...base} closed />);
    const tag = deleteTag(html);
    expect(tag).not.toContain("aria-disabled");
    expect(tag).not.toContain("disabled");
    expect(html).not.toContain("Revoke access first");
  });

  it("keeps Delete disabled while the typed name is wrong", () => {
    for (const typed of ["", "Oakwood", "oakwood primary", "Oakwood Primary School"]) {
      expect(deleteTag(confirm(typed))).toContain("disabled");
    }
  });

  it("enables Delete once the exact name is typed", () => {
    expect(deleteTag(confirm(NAME))).not.toContain("disabled");
    expect(deleteTag(confirm(`  ${NAME} `))).not.toContain("disabled");
  });

  it("spells out what is lost before asking for the name", () => {
    const html = confirm("");
    expect(html).toContain("2 classes");
    expect(html).toContain("48 pupil accounts");
  });

  it("matches the name exactly, ignoring only outer spaces", () => {
    expect(nameMatches(NAME, NAME)).toBe(true);
    expect(nameMatches(` ${NAME}\t`, NAME)).toBe(true);
    expect(nameMatches(NAME.toLowerCase(), NAME)).toBe(false);
    expect(nameMatches("", NAME)).toBe(false);
  });
});
