import type { LearnScreen, ModuleManifest, Phase } from "@/app/ai-cleared/engine/types";
import type { ModuleSummary } from "@/app/ai-cleared/manifests";

/* AI Fluent's key cards (UAT 12-14, point 20): the Learn screen worth
 * keeping to hand in each module ("4 ways to iterate" in Module 3), open
 * from the player's top bar on any Learn or Practise screen. The cards are
 * the Learn screens themselves, named by index in the manifest
 * (ModuleManifest.keyCards), so there is no second copy of the words. */

export type KeyCardSet = { n: number; title: string; screens: LearnScreen[] };

/* One module's key cards, the key one first; null for a module without. */
export function keyCardSetOf(m: ModuleManifest): KeyCardSet | null {
  const screens = (m.keyCards ?? []).map((i) => m.learn[i]).filter((s): s is LearnScreen => !!s);
  return screens.length ? { n: m.n, title: m.title, screens } : null;
}

/* What the Key card drawer shows: this module's cards first, then the cards
 * of every earlier module the learner has reached or completed, in course
 * order, so "4 ways to iterate" stays to hand in Module 5. Empty when this
 * module has no key card (AI Cleared, Cyber Awareness): no button. */
export function keyCardSets(current: ModuleManifest, list: ModuleSummary[], getModule: (n: number) => ModuleManifest | null, reached: Iterable<number>): KeyCardSet[] {
  const own = keyCardSetOf(current);
  if (!own) return [];
  const seen = new Set(reached);
  const earlier = list
    .filter((m) => m.n < current.n && seen.has(m.n))
    .map((m) => getModule(m.n))
    .map((m) => (m ? keyCardSetOf(m) : null))
    .filter((s): s is KeyCardSet => !!s);
  return [own, ...earlier];
}

/* Learn and Practise only: on Prove the card would give answers away, and
 * the result screen is a step away from a retry. */
export function keyCardShown(phase: Phase): boolean {
  return phase === "learn" || phase === "practise";
}

/* The short name of a card: its Learn eyebrow without "Learn · ", or the
 * module's title for an intro ("Module 9 of 9 · about 22 minutes"). */
export function keyCardLabel(L: LearnScreen, moduleTitle: string): string {
  const m = /^Learn\s*·\s*(.+)$/.exec(L.eyebrow.trim());
  const s = m ? m[1] : moduleTitle;
  return s.charAt(0).toUpperCase() + s.slice(1);
}
