/* Where Word's comment cards sit in the margin. Each card starts level with
 * the words it is on, and cards never overlap: a card that would run into
 * the one above moves down. A card beside text the learner can see is then
 * lifted, if it must be, so its foot (Reply and Resolve) is inside the
 * window rather than cut off by the bottom edge; the cards above it make
 * room. All in page units, top down. Pure, so it is unit-tested. */

export type CardIn = { id: string; anchor: number; h: number };
export type View = { top: number; bottom: number };

export const CARD_GAP = 8;
export const VIEW_MARGIN = 12;

export function placeCards(cards: CardIn[], view: View | null, gap = CARD_GAP, margin = VIEW_MARGIN): Record<string, number> {
  const ys: number[] = [];
  let floor = 0;
  for (const c of cards) {
    const y = Math.max(c.anchor - 8, floor);
    ys.push(y);
    floor = y + c.h + gap;
  }
  if (view) {
    let ceil = Infinity;
    for (let i = cards.length - 1; i >= 0; i--) {
      const c = cards[i];
      let y = ys[i];
      const seen = c.anchor >= view.top && c.anchor < view.bottom;
      if (seen) y = Math.min(y, view.bottom - margin - c.h);
      // never lift a card past the top of the window (or the page)
      y = Math.max(y, Math.min(ys[i], Math.max(view.top + margin, 0)));
      // and never onto the card below it
      y = Math.max(0, Math.min(y, ceil - gap - c.h));
      ys[i] = y;
      ceil = y;
    }
  }
  const out: Record<string, number> = {};
  cards.forEach((c, i) => (out[c.id] = Math.round(ys[i])));
  return out;
}
