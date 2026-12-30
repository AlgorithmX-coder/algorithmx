import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import DeleteIndividualButton, { DeleteIndividualView, emailMatches } from "./DeleteIndividualButton";

const EMAIL = "sam@home.test";
const noop = () => {};
const FREE = { paid: false, unrefunded: false };
const PAID = { paid: true, unrefunded: true };
const REFUNDED = { paid: true, unrefunded: false };
const view = (typed: string, refusal: string | null = null, notice = FREE, ticked = false) =>
  renderToStaticMarkup(
    <DeleteIndividualView email={EMAIL} refusal={refusal} notice={notice} typed={typed} ticked={ticked} busy={false} err={null} onType={noop} onTick={noop} onDelete={noop} />,
  );

/** The opening tag of the danger button whose text is "Delete account". */
const deleteTag = (html: string) => {
  const m = html.match(/<button[^>]*ad-btn-danger[^>]*>(?=Delete account<)/);
  expect(m, "delete button present").not.toBeNull();
  return m![0];
};

describe("DeleteIndividualButton", () => {
  it("starts with the confirm box and the button disabled", () => {
    const html = renderToStaticMarkup(<DeleteIndividualButton userId="u1" email={EMAIL} refusal={null} notice={FREE} />);
    expect(html).not.toContain('type="checkbox"');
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
    const why = "This person belongs to Kestrel Legal. Remove them from that firm&#x27;s page in Firms.";
    const html = view("", "This person belongs to Kestrel Legal. Remove them from that firm's page in Firms.", PAID);
    const tag = deleteTag(html);
    expect(tag).toContain('aria-disabled="true"');
    expect(html).toContain(why);
    expect(html).not.toContain('type="checkbox"');
    expect(html).not.toContain("to confirm");
    const described = tag.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(described).toBeTruthy();
    expect(html).toContain(`id="${described}"`);
  });

  it("warns about a paying customer and shows the tick box", () => {
    const html = view("", null, PAID);
    expect(html).toContain("This person has paid. Deleting the account does not refund them. If they are owed money, refund them in Stripe first.");
    expect(html).toContain("The payment record is kept.");
    expect(html).toMatch(/<label[^>]*><input type="checkbox"[^>]*\/>Delete this paying customer&#x27;s account<\/label>/);
  });

  it("says so when every payment is already refunded", () => {
    const html = view("", null, REFUNDED);
    expect(html).toContain("This person has a refunded payment.");
    expect(html).toContain("The payment record is kept.");
    expect(html).not.toContain("does not refund them");
    expect(html).toContain('type="checkbox"');
  });

  it("arms for a paying customer only when ticked and typed", () => {
    for (const notice of [PAID, REFUNDED]) {
      expect(deleteTag(view(EMAIL, null, notice, false))).toContain("disabled");
      expect(deleteTag(view("sam", null, notice, true))).toContain("disabled");
      expect(deleteTag(view(EMAIL, null, notice, true))).not.toContain("disabled");
      expect(deleteTag(view(EMAIL, null, notice, true))).toContain('data-armed="true"');
    }
  });
});
