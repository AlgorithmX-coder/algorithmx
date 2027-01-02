/* Makes the eight small pictures the homepage laptop flicks through, from the
 * course card art already in public/. Run from the repo root:
 *   node scripts/make-home-slides.mjs
 * Each crop is the laptop screen's own shape (640 x 452), with the person kept
 * right of centre so the course name has the lower left. */
import { mkdir, stat } from "node:fs/promises";
import sharp from "sharp";

const OUT = "public/home-bg/slides";
const W = 640, H = 452, MAX_BYTES = 40 * 1024;

/* x, y: where the crop sits in the room left over, 0 left or top to 1 right or bottom */
const SLIDES = [
  ["cyber-heroes", "public/characters/cyberheroes-card.jpg", 1],
  ["cyber-explorers", "public/explorers/scenes/explorers-card-v4.jpg", 1],
  ["cyber-ops", "public/operators/cyberops-card-v2.jpg", 1],
  ["cyber-pro", "public/characters/cyberpro-card.jpg", 1],
  ["ai-fluent", "public/corporate/cards/ai-fluent.webp", 0.6],
  ["ai-cleared", "public/corporate/cards/ai-cleared.webp", 1],
  ["cyber-awareness", "public/corporate/cards/cyber-awareness.webp", 1],
  ["desk-ready", "public/desk-ready/card.webp", 0, 0.27],
];

await mkdir(OUT, { recursive: true });
for (const [name, src, x, y = 0] of SLIDES) {
  const meta = await sharp(src).metadata();
  const width = Math.min(meta.width, Math.round(meta.height * (W / H)));
  const height = Math.min(meta.height, Math.round(width * (H / W)));
  const left = Math.round((meta.width - width) * x);
  const top = Math.round((meta.height - height) * y);
  const to = `${OUT}/${name}.webp`;
  for (let quality = 76; ; quality -= 4) {
    await sharp(src).extract({ left, top, width, height }).resize(W, H).webp({ quality, effort: 6 }).toFile(to);
    const { size } = await stat(to);
    if (size <= MAX_BYTES || quality <= 48) { console.log(name, `${(size / 1024).toFixed(1)} KB`, `q${quality}`); break; }
  }
}
