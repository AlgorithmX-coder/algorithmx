/* Builds the "Night foil" certificate assets (owner approved, 2026-12-23).
 *
 *   node scripts/build-night-certificates.mjs
 *
 * What it makes:
 *  - public/certificates/night/: the dark-ground course lockups, the two
 *    accreditation seals, the CPD Provider Member badge and the signature,
 *    as PNG. The on-screen certificate (app/components/certificate) shows
 *    these, and they are also the sources for the PDF assets below.
 *  - app/lib/certificateNightArt.ts: the same images as base64 for jsPDF,
 *    plus the foil rule.
 *  - app/lib/certificateNightGrounds.ts (one ground per course) and
 *    app/lib/certificateNightHeroes.ts (one per Cyber Heroes milestone week,
 *    with its picture and gold medal), as JPEG. A
 *    ground is everything on the certificate that never changes: the dark
 *    gradient, the dot lattice, the foil border, the seal's white disc and
 *    its glow, and for Cyber Heroes the picture and the medal.
 *  - app/lib/certificateFonts.ts: Space Grotesk, JetBrains Mono (cut to the
 *    characters the labels use) and Fredoka, for jsPDF.
 *  - app/lib/accreditationSeals.ts: the official seals for jsPDF.
 *
 * The lockups and the seals are the brand pack's own files, never redrawn.
 * Set BRAND_PACK to the brand pack folder to copy them in afresh; without
 * it the copies already in public/certificates/night are used. The fonts
 * come from Google Fonts, so this needs the network. Microsoft Edge is used
 * to draw the grounds and the signature (channel "msedge"). */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUB = path.join(ROOT, "public/certificates/night");
const LIB = path.join(ROOT, "app/lib");
const BRAND = process.env.BRAND_PACK;

/* Design units: the certificate is drawn on a 1123 x 794 page (A4 at 96
 * dpi). Images are stored at SCALE times that. */
const W = 1123;
const H = 794;
const SCALE = 2;

/* Kept in step with NIGHT_LOOKS in app/lib/nightCertificate.ts. */
const COURSES = {
  "cyber-heroes": { accent: "#a86200", lockupW: 310 },
  "cyber-explorers": { accent: "#0a6675", lockupW: 330 },
  "cyber-ops": { accent: "#5744c9", lockupW: 250 },
  "cyber-pro": { accent: "#b4470f", lockupW: 250 },
  "desk-ready": { accent: "#3a6ee0", lockupW: 235 },
  "ai-cleared": { accent: "#0a7085", lockupW: 215 },
  "ai-fluent": { accent: "#4b3fc0", lockupW: 215 },
  "cyber-awareness": { accent: "#a5117f", lockupW: 260 },
};
/* Cyber Heroes: the week's picture and its gold medal. */
const HEROES = {
  5: { art: "public/characters/celebrating.png", medal: "public/cyberheroes/badges/week-05-kind-defender.png" },
  10: { art: "public/characters/heroic.png", medal: "public/cyberheroes/badges/week-10-pull-noticer.png" },
  15: { art: "public/characters/adam-layla-happy.png", medal: "public/cyberheroes/badges/week-15-fact-checker.png" },
  20: { art: "public/characters/graduation.png", medal: "public/cyberheroes/badges/week-20-certified-cyber-hero.png" },
};
const SEALS = { cpd: "cpd-accredited-course-CPD26-803-transparent-1200.png", ylea: "ylea-accredited-course-CPD26-126-transparent-1200.png" };
const SEAL_PX = 360;
/* 256-colour PNG: indistinguishable here at a third of the size. */
const PALETTE = { palette: true, quality: 100, effort: 10, compressionLevel: 9 };

const b64 = (buf) => buf.toString("base64");
const dataUrl = (buf, type) => `data:${type};base64,${b64(buf)}`;

async function copyBrandPack() {
  if (!BRAND) return;
  for (const [slug, c] of Object.entries(COURSES)) {
    const src = path.join(BRAND, slug, `${slug}-lockup-dark-bg-2048.png`);
    await sharp(src).resize({ width: Math.round(c.lockupW * 3) }).png(PALETTE).toFile(path.join(PUB, `lockup-${slug}.png`));
  }
  for (const [k, f] of Object.entries(SEALS)) {
    await sharp(path.join(BRAND, "accreditation", f)).resize({ width: SEAL_PX }).png(PALETTE).toFile(path.join(PUB, `seal-${k}.png`));
  }
  await sharp(path.join(ROOT, "public/logos/cpd-provider-member.webp")).resize({ height: 150 }).png(PALETTE).toFile(path.join(PUB, "provider-member.png"));
}

async function fonts() {
  const ua = { "User-Agent": "Mozilla/4.0" };
  const get = async (family, weight, text) => {
    const q = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}${text ? `&text=${encodeURIComponent(text)}` : ""}`;
    const css = await (await fetch(q, { headers: ua })).text();
    const url = css.match(/url\((https:[^)]+)\)/)?.[1];
    if (!url) throw new Error(`No font for ${family} ${weight}`);
    return Buffer.from(await (await fetch(url, { headers: ua })).arrayBuffer());
  };
  let ascii = "";
  for (let c = 32; c < 127; c++) ascii += String.fromCharCode(c);
  ascii += "·–’";
  const list = [
    ["SPACE_GROTESK_400", "Space Grotesk", 400],
    ["SPACE_GROTESK_600", "Space Grotesk", 600],
    ["SPACE_GROTESK_700", "Space Grotesk", 700],
    ["JETBRAINS_MONO_400", "JetBrains Mono", 400, ascii],
    ["JETBRAINS_MONO_600", "JetBrains Mono", 600, ascii],
    ["FREDOKA_700", "Fredoka", 700],
  ];
  let out = `/* The certificate's typefaces for jsPDF, as base64 TrueType: Space Grotesk,
 * JetBrains Mono (cut to the characters the labels and chips use) and
 * Fredoka (the Cyber Heroes name). All SIL Open Font License, from Google
 * Fonts. Generated by scripts/build-night-certificates.mjs: do not edit. */\n\n`;
  for (const [name, family, weight, text] of list) out += `export const ${name} = "${b64(await get(family, weight, text))}";\n`;
  fs.writeFileSync(path.join(LIB, "certificateFonts.ts"), out);
  return get("Mrs Saint Delafield", 400);
}

/* The ground's markup and style: the approved design with every word and
 * every image that is drawn on top taken out. */
const GROUND_CSS = `
*{box-sizing:border-box;margin:0}body{margin:0;background:#000}
.pg{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:radial-gradient(ellipse at 18% 10%,color-mix(in srgb,var(--a) 38%,#0b1226) 0,#0a1022 42%,#050812 100%)}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.09) 1px,transparent 1.2px);background-size:22px 22px;mask-image:linear-gradient(120deg,transparent 30%,#000)}
.foil{position:absolute;inset:16px;border-radius:14px;padding:2px;background:linear-gradient(120deg,#39e6ff,#7b6cff 35%,#ff7ad9 62%,#ffc86b 82%,#39e6ff);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.art{position:absolute;right:0;top:0;height:100%;width:58%;object-fit:cover;object-position:30% 50%;mask-image:linear-gradient(90deg,transparent 0,rgba(0,0,0,.55) 45%,#000 80%);opacity:.9}
.sealbox{position:absolute;right:62px;top:150px;width:200px;text-align:center}
.disc{width:176px;height:176px;margin:0 auto;border-radius:50%;background:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.14),0 0 60px color-mix(in srgb,var(--a) 70%,#39e6ff)}
.heroes .sealbox{top:auto;bottom:66px;right:54px;width:330px;display:grid;grid-template-columns:150px 150px;gap:6px 20px;align-items:center}
.heroes .medal{height:158px;justify-self:center;filter:drop-shadow(0 8px 22px rgba(0,0,0,.6))}
.heroes .disc{width:140px;height:140px}
.heroes .sl{grid-column:1/3;height:24px;background:rgba(5,8,18,.7);border-radius:6px}
`;
const fileUrl = (p) => `file:///${path.resolve(ROOT, p).replace(/\\/g, "/")}`;
const ground = (course, week) => {
  const c = COURSES[course];
  const h = week ? HEROES[week] : null;
  return `<!doctype html><meta charset=utf-8><style>${GROUND_CSS}</style>
<div class="pg ${h ? "heroes" : ""}" style="--a:${c.accent}">${h ? `<img class="art" src="${fileUrl(h.art)}">` : ""}<div class="dots"></div><div class="foil"></div>
<div class="sealbox">${h ? `<img class="medal" src="${fileUrl(h.medal)}">` : ""}<div class="disc"></div>${h ? `<div class="sl"></div>` : ""}</div></div>`;
};

async function main() {
  fs.mkdirSync(PUB, { recursive: true });
  await copyBrandPack();
  const script = await fonts();

  const browser = await chromium.launch({ channel: "msedge" });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });

  /* the grounds */
  const grounds = {};
  for (const course of Object.keys(COURSES)) {
    for (const week of course === "cyber-heroes" ? [5, 10, 15, 20] : [null]) {
      const file = path.join(PUB, "_ground.html");
      fs.writeFileSync(file, ground(course, week));
      await page.goto(fileUrl(path.relative(ROOT, file)));
      await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
      await page.waitForTimeout(150);
      const png = await page.screenshot({ type: "png" });
      grounds[week ? `${course}-${week}` : course] = await sharp(png).jpeg({ quality: week ? 80 : 84, mozjpeg: true, chromaSubsampling: "4:4:4" }).toBuffer();
      fs.rmSync(file);
    }
  }

  /* the signature: "Asad Jalal" in Mrs Saint Delafield, white, turned 3
     degrees, on a see-through ground. Its box is recorded in design units
     from the left end of the signature line, so the PDF and the screen
     place it the same way. */
  const fontUrl = dataUrl(script, "font/ttf");
  await page.setViewportSize({ width: 400, height: 160 });
  await page.setContent(`<!doctype html><style>@font-face{font-family:Sig;src:url(${fontUrl})}body{margin:0;background:transparent}
  .sig{position:absolute;left:40px;top:20px;width:230px}.sig em{display:block;font:normal 50px/1 Sig;color:#fff;transform:rotate(-3deg);transform-origin:left;margin-bottom:-4px;white-space:nowrap}.sig span{display:block;height:1px}</style>
  <div class="sig"><em>Asad Jalal</em><span></span></div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  const box = await page.evaluate(() => {
    const em = document.querySelector(".sig em").getBoundingClientRect();
    const line = document.querySelector(".sig span").getBoundingClientRect();
    return { x: em.left - 10, y: em.top - 12, w: em.width + 20, h: em.height + 22, lineX: line.left, lineY: line.top };
  });
  const sigPx = 4;
  const sigPage = await browser.newPage({ viewport: { width: 400, height: 160 }, deviceScaleFactor: sigPx });
  await sigPage.setContent(await page.content());
  await sigPage.evaluate(() => document.fonts.ready);
  await sigPage.waitForTimeout(200);
  const sig = await sharp(await sigPage.screenshot({ type: "png", omitBackground: true, clip: { x: box.x, y: box.y, width: box.w, height: box.h } })).trim({ threshold: 1 }).png(PALETTE).toBuffer({ resolveWithObject: true });
  /* where the trimmed picture sits, in design units from the line's left end */
  const sigInfo = {
    dx: +(box.x - box.lineX + sig.info.trimOffsetLeft * -1 / sigPx).toFixed(2),
    dy: +(box.y - box.lineY + sig.info.trimOffsetTop * -1 / sigPx).toFixed(2),
    w: +(sig.info.width / sigPx).toFixed(2),
    h: +(sig.info.height / sigPx).toFixed(2),
  };
  fs.writeFileSync(path.join(PUB, "signature.png"), sig.data);

  /* the foil rule under the name: 360 x 3, rounded */
  await page.setViewportSize({ width: 360, height: 3 });
  await page.setContent(`<!doctype html><style>body{margin:0;background:transparent}i{display:block;width:360px;height:3px;border-radius:3px;background:linear-gradient(90deg,#39e6ff,#7b6cff,#ff7ad9,#ffc86b)}</style><i></i>`);
  const rulePage = await browser.newPage({ viewport: { width: 360, height: 3 }, deviceScaleFactor: 4 });
  await rulePage.setContent(await page.content());
  const rule = await sharp(await rulePage.screenshot({ type: "png", omitBackground: true })).png({ compressionLevel: 9 }).toBuffer();
  await browser.close();

  /* the PDF's images */
  const meta = async (buf) => sharp(buf).metadata();
  const img = async (name, file) => {
    const buf = fs.readFileSync(file);
    const m = await meta(buf);
    return `export const ${name}: NightImage = { w: ${m.width}, h: ${m.height}, png: "${b64(buf)}" };\n`;
  };
  let art = `/* The Night foil certificate's images for jsPDF, as base64 PNG: the
 * dark-ground course lockups (brand pack, never redrawn), the CPD Provider
 * Member badge, the signature and the foil rule. Generated by
 * scripts/build-night-certificates.mjs from public/certificates/night: do
 * not edit by hand. Server only. */

import type { CertificateCourse } from "./accreditation";

export interface NightImage {
  png: string;
  w: number;
  h: number;
}

`;
  const lockNames = {};
  for (const slug of Object.keys(COURSES)) {
    const n = `LOCKUP_${slug.toUpperCase().replace(/-/g, "_")}`;
    lockNames[slug] = n;
    art += await img(n, path.join(PUB, `lockup-${slug}.png`));
  }
  art += `\nexport const NIGHT_LOCKUPS: Record<CertificateCourse, NightImage> = {\n${Object.entries(lockNames).map(([s, n]) => `  "${s}": ${n},`).join("\n")}\n};\n\n`;
  art += await img("PROVIDER_MEMBER", path.join(PUB, "provider-member.png"));
  art += await img("SIGNATURE", path.join(PUB, "signature.png"));
  art += `/** Where the signature sits, in design units from the left end of the signature line. */\nexport const SIGNATURE_BOX = ${JSON.stringify(sigInfo)};\n`;
  const rm = await meta(rule);
  art += `export const FOIL_RULE: NightImage = { w: ${rm.width}, h: ${rm.height}, png: "${b64(rule)}" };\n`;
  fs.writeFileSync(path.join(LIB, "certificateNightArt.ts"), art);

  const head = (what) => `/* The Night foil certificate's grounds ${what}, as base64 JPEG at ${SCALE}x
 * the ${W} x ${H} design page. Everything on the paper that never changes
 * is in the ground; the words, the lockup, the seal and the signature are
 * drawn on top (certificateSheet.ts). Generated by
 * scripts/build-night-certificates.mjs: do not edit by hand. Server only. */

`;
  const line = ([k, buf]) => `export const GROUND_${k.toUpperCase().replace(/-/g, "_")} = "${b64(buf)}";\n`;
  const all = Object.entries(grounds);
  fs.writeFileSync(path.join(LIB, "certificateNightGrounds.ts"), head("for each course") + all.filter(([k]) => !k.startsWith("cyber-heroes")).map(line).join(""));
  fs.writeFileSync(path.join(LIB, "certificateNightHeroes.ts"), head("for each Cyber Heroes milestone week, with that week's picture and gold medal") + all.filter(([k]) => k.startsWith("cyber-heroes")).map(line).join(""));

  const seal = async (k) => fs.readFileSync(path.join(PUB, `seal-${k}.png`));
  fs.writeFileSync(
    path.join(LIB, "accreditationSeals.ts"),
    `/* The official accreditation seals, as PNG data URLs, for the certificate PDF.
 *
 * CPD International Group, 2026-12-16: CPD Accredited Course CPD26-803 and
 * YLEA Accredited Course CPD26-126. Cut from the files the owner was sent
 * (brand pack, accreditation), ${SEAL_PX}px square with a see-through ground.
 * Generated by scripts/build-night-certificates.mjs: do not edit by hand. */

export const CPD_SEAL_PNG =
  "${dataUrl(await seal("cpd"), "image/png")}";

export const YLEA_SEAL_PNG =
  "${dataUrl(await seal("ylea"), "image/png")}";

export const SEAL_PX = ${SEAL_PX};
`,
  );

  for (const f of ["certificateFonts.ts", "certificateNightArt.ts", "certificateNightGrounds.ts", "certificateNightHeroes.ts", "accreditationSeals.ts"]) {
    console.log(f, Math.round(fs.statSync(path.join(LIB, f)).size / 1024), "KB");
  }
  for (const [k, buf] of Object.entries(grounds)) console.log("  ground", k, Math.round(buf.length / 1024), "KB");
  console.log("signature box", sigInfo);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
