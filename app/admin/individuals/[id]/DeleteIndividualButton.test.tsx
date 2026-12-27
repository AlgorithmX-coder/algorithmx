import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import DeleteIndividualButton, { DeleteIndividualView, emailMatches } from "./DeleteIndividualButton";

const EMAIL = "sam@home.test";
const noop = () => {};
const view = (typed: string, refusal: string | null = null) =>
  renderToStaticMarkup(<DeleteIndividualView email={EMAIL} refusal={refusal} typed={typed} busy={false} err={null} onType={noop} onDelete={noop} />);

/** The opening tag of the danger button whose text is "Delete account". */
const deleteTag = (html: string) => {
  const m = html.match(/<button[^>]*ad-btn-danger[^>]*>(?=Delete account<)/);
  expect(m, "delete button present").not.toBeNull();
  return m![0];
};

describe("DeleteIndividualButton", () => {
  it("starts with the confirm box and the button disabled", () => {
    const html = renderToStaticMarkup(<DeleteIndividualButton userId="u1" email={EMAIL} refusal={null} />);
    expect(html).toContain(`Type <b>${EMAIL}</b> to confirm`);
    expect(deleteTag(html)).toContain("disabled");
  });

  it("stays disabled until the exact address is typed", () => {
    for (const typed of ["", "sam", "sam@home", "sam@home.test.uk"]) expect(deleteTag(view(typed))).toContain("disabled");
    expect(deleteTag(view(EMAIL))).not.toContain("disabled");
    expect(deleteTag(view(EMAIL))).toContain('data-armed="true"');
  });

  it("ignores case and stray spaces in the typed address", () => {
    expect(emailMatches("  Sam@Home.TEST ", EMAIL)).toBe(true);
    expect(emailMatches("sam@home.tes", EMAIL)).toBe(false);
  });

  it("shows the reason, greyed, when the account cannot be deleted here", () => {
    const html = view("", "This person has paid. Refund first.");
    const tag = deleteTag(html);
    expect(tag).toContain('aria-disabled="true"');
    expect(html).toContain("This person has paid. Refund first.");
    expect(html).not.toContain("to confirm");
    const described = tag.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(described).toBeTruthy();
    expect(html).toContain(`id="${described}"`);
  });
});
