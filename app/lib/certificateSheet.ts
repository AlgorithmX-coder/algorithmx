import { jsPDF } from "jspdf";
import { accreditationLine, accreditationsFor, type AccreditationScheme } from "@/app/lib/accreditation";
import { NIGHT_LOCKUP_RATIO, NIGHT_LOOKS, NIGHT_PAGE, NIGHT_SIGNATORY, nightEyebrow, type CertificateSheet, type HeroesWeek } from "@/app/lib/nightCertificate";
import { FOIL_RULE, NIGHT_LOCKUPS, PROVIDER_MEMBER, SIGNATURE, SIGNATURE_BOX, type NightImage } from "@/app/lib/certificateNightArt";
import {
  GROUND_AI_CLEARED,
  GROUND_AI_FLUENT,
  GROUND_CYBER_AWARENESS,
  GROUND_CYBER_EXPLORERS,
  GROUND_CYBER_OPS,
  GROUND_CYBER_PRO,
  GROUND_DESK_READY,
} from "@/app/lib/certificateNightGrounds";
import { GROUND_CYBER_HEROES_5, GROUND_CYBER_HEROES_10, GROUND_CYBER_HEROES_15, GROUND_CYBER_HEROES_20 } from "@/app/lib/certificateNightHeroes";
import { FREDOKA_700, JETBRAINS_MONO_400, JETBRAINS_MONO_600, SPACE_GROTESK_400, SPACE_GROTESK_600, SPACE_GROTESK_700 } from "@/app/lib/certificateFonts";

export type { CertificateSheet, SheetFact } from "@/app/lib/nightCertificate";

/* The certificate PDF: the "Night foil" design (owner approved,
 * 2026-12-23), for every course, Cyber Heroes included.
 *
 * The page is laid out in the design's own units (a 1123 x 794 page, the
 * approved mock-up's pixels) and turned into millimetres as it is drawn, so
 * every size here can be checked against the mock-up and against the
 * on-screen certificate (app/components/certificate/night-certificate.css),
 * which uses the same numbers.
 *
 * What never changes for a course is one picture, the ground
 * (certificateNightGrounds.ts, certificateNightHeroes.ts): the dark
 * gradient, the dot lattice, the foil border, the seal's white disc and
 * glow, and for Cyber Heroes the week's picture and gold medal. On top go
 * the course's lockup, the words, the chips, the facts, the seal with its
 * line, the CPD Provider Member badge (company courses) and the signature.
 * Text is set in Space Grotesk and JetBrains Mono (Fredoka for a Cyber
 * Hero's name), embedded, so a name in any Latin script prints as typed.
 *
 * The holder's name shrinks to fit, and goes onto two lines when even a
 * smaller size will not hold it, so it never runs under the seal; so does a
 * long company name. More modules than the summary can name go on a second
 * page in the same look. Server only: never import from a client
 * component. */

export const SHEET_W = 297;
export const SHEET_H = 210;

/** Millimetres per design unit, and points per design unit. */
const K = SHEET_W / NIGHT_PAGE.w;
const PT = (K * 72) / 25.4;

const GROUNDS: Record<Exclude<CertificateSheet["course"], "cyber-heroes">, string> = {
  "cyber-explorers": GROUND_CYBER_EXPLORERS,
  "cyber-ops": GROUND_CYBER_OPS,
  "cyber-pro": GROUND_CYBER_PRO,
  "desk-ready": GROUND_DESK_READY,
  "ai-cleared": GROUND_AI_CLEARED,
  "ai-fluent": GROUND_AI_FLUENT,
  "cyber-awareness": GROUND_CYBER_AWARENESS,
};
const HEROES_GROUNDS: Record<HeroesWeek, string> = {
  5: GROUND_CYBER_HEROES_5,
  10: GROUND_CYBER_HEROES_10,
  15: GROUND_CYBER_HEROES_15,
  20: GROUND_CYBER_HEROES_20,
};

/* The colours, as the mock-up has them. Where the mock-up uses a
 * see-through white, this is that white over the ground. */
const C = {
  eyebrow: "#8fe9ff",
  pre: "#aab6d3",
  did: "#c9d3ea",
  summary: "#b9c4dc",
  white: "#ffffff",
  heroName: "#ffe9b0",
  chipLine: "#3f677a",
  label: "#7f8cab",
  sealLine: "#dfe6f7",
  sigLine: "#777b86",
};

/* The faces, and each one's ascent and descent (per em), for placing a
 * baseline inside a CSS line box. */
type Face = "sg" | "sg6" | "sgb" | "mono" | "monob" | "fredoka";
const FACES: Record<Face, { family: string; style: string; asc: number; desc: number }> = {
  sg: { family: "SpaceGrotesk", style: "normal", asc: 0.984, desc: 0.292 },
  sg6: { family: "SpaceGroteskSemi", style: "normal", asc: 0.984, desc: 0.292 },
  sgb: { family: "SpaceGrotesk", style: "bold", asc: 0.984, desc: 0.292 },
  mono: { family: "JetBrainsMono", style: "normal", asc: 1.02, desc: 0.3 },
  monob: { family: "JetBrainsMono", style: "bold", asc: 1.02, desc: 0.3 },
  fredoka: { family: "Fredoka", style: "bold", asc: 0.974, desc: 0.236 },
};
/** CSS "line-height: normal" for a face, as a multiple of its size. */
const normal = (face: Face) => FACES[face].asc + FACES[face].desc;

/* The layout, in design units (the mock-up's CSS). */
const L = {
  left: 76,
  top: 62,
  /** The text column's right edge: clear of the seal. */
  right: 805,
  heroesRight: 685,
  /** The top row and the foot run on to here. */
  wide: 1045,
  footTop: 653,
  factsTop: 701,
  sigLineY: 699,
  sigW: 230,
  seal: { x: 883, y: 160, size: 156, lineX: 961, lineTop: 338, lineW: 200 },
  heroesSeal: { x: 922, y: 545, size: 124, lineX: 899, lineTop: 709, lineW: 304, boxLeft: 739 },
};

/** Draws in design units on a jsPDF page. */
class Pen {
  private face: Face = "sg";
  private size = 12;
  constructor(readonly doc: jsPDF) {}

  set(face: Face, size: number, colour: string) {
    this.face = face;
    this.size = size;
    this.doc.setFont(FACES[face].family, FACES[face].style);
    this.doc.setFontSize(size * PT);
    this.doc.setTextColor(colour);
    return this;
  }

  /** Width in design units, letter spacing included (after every letter
   *  but the last; `trailing` counts the last one too, as CSS does). */
  width(s: string, spacing = 0, trailing = false): number {
    const n = [...s].length;
    return this.doc.getTextWidth(s) / K + spacing * Math.max(0, trailing ? n : n - 1);
  }

  /** The baseline of a line box of height `lineH` whose top is `top`. */
  baseline(top: number, lineH: number): number {
    const f = FACES[this.face];
    return top + (lineH - (f.asc + f.desc) * this.size) / 2 + f.asc * this.size;
  }

  text(s: string, x: number, baseline: number, spacing = 0) {
    this.doc.text(s, x * K, baseline * K, spacing ? { charSpace: spacing * K } : undefined);
  }

  /** Lines no wider than `room`, in the current face. */
  wrap(s: string, room: number): string[] {
    return this.doc.splitTextToSize(s, room * K) as string[];
  }

  /** The largest size, from `size` down to `least`, at which `s` fits. */
  fit(face: Face, s: string, size: number, least: number, room: number, spacingEm = 0): number {
    this.set(face, size, C.white);
    const w = this.width(s, spacingEm * size);
    return w > room ? Math.max(least, (size * room) / w) : size;
  }

  image(img: NightImage, x: number, y: number, w: number, h: number) {
    this.doc.addImage(img.png, "PNG", x * K, y * K, w * K, h * K, undefined, "FAST");
  }
}

function addFonts(doc: jsPDF, heroes: boolean) {
  const add = (file: string, data: string, family: string, style: string) => {
    doc.addFileToVFS(file, data);
    doc.addFont(file, family, style);
  };
  add("SpaceGrotesk-Regular.ttf", SPACE_GROTESK_400, "SpaceGrotesk", "normal");
  add("SpaceGrotesk-SemiBold.ttf", SPACE_GROTESK_600, "SpaceGroteskSemi", "normal");
  add("SpaceGrotesk-Bold.ttf", SPACE_GROTESK_700, "SpaceGrotesk", "bold");
  add("JetBrainsMono-Regular.ttf", JETBRAINS_MONO_400, "JetBrainsMono", "normal");
  add("JetBrainsMono-SemiBold.ttf", JETBRAINS_MONO_600, "JetBrainsMono", "bold");
  if (heroes) add("Fredoka-Bold.ttf", FREDOKA_700, "Fredoka", "bold");
}

/** The holder's name: one line, as large as fits from the design's size
 *  down; or, when it would have to go below 40, two lines split at the
 *  word that balances them best. */
function holderLayout(pen: Pen, name: string, heroes: boolean, room: number): { lines: string[]; size: number } {
  const face: Face = heroes ? "fredoka" : "sgb";
  const spacingEm = heroes ? 0 : -0.02;
  const clean = name.trim();
  const one = pen.fit(face, clean, heroes ? 60 : 62, 22, room, spacingEm);
  const words = clean.split(/\s+/);
  if (one >= 40 || words.length < 2) return { lines: [clean], size: one };
  pen.set(face, 100, C.white);
  let best: string[] = [clean];
  let bestW = Infinity;
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const w = Math.max(...pair.map((p) => pen.width(p)));
    if (w < bestW) {
      bestW = w;
      best = pair;
    }
  }
  const longest = pen.width(best[0]) >= pen.width(best[1]) ? best[0] : best[1];
  return { lines: best, size: pen.fit(face, longest, 52, 22, room, spacingEm) };
}

/** The PDF, as bytes. `accreditations` is for tests: leave it out and the
 *  course's own are drawn. */
export function renderCertificatePdf(sheet: CertificateSheet, accreditations: AccreditationScheme[] = accreditationsFor(sheet.course)): ArrayBuffer {
  const heroes = sheet.course === "cyber-heroes";
  if (heroes !== !!sheet.heroes) throw new Error("A Cyber Heroes certificate, and only one, carries a milestone week");
  const ground = sheet.heroes ? HEROES_GROUNDS[sheet.heroes.week] : GROUNDS[sheet.course as keyof typeof GROUNDS];
  if (!ground) throw new Error(`No certificate ground for ${sheet.course}`);

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  addFonts(doc, heroes);
  const pen = new Pen(doc);

  drawFrame(pen, sheet, ground, nightEyebrow(sheet), accreditations);
  drawBody(pen, sheet);
  drawFoot(pen, sheet);
  if (sheet.listed?.items.length) {
    doc.addPage("a4", "landscape");
    drawFrame(pen, sheet, ground, sheet.listed.heading, accreditations);
    drawListed(pen, sheet);
    drawFoot(pen, sheet);
  }

  const kind = nightEyebrow(sheet).toLowerCase();
  doc.setProperties({
    title: `${sheet.holder} - ${sheet.courseName} ${kind}`,
    subject: `${sheet.courseName} ${kind}`,
    creator: "AlgorithmX",
    author: "AlgorithmX",
  });
  return doc.output("arraybuffer");
}

/** Where the top row (the lockup, and on Cyber Heroes the eyebrow under
 *  it) ends. */
function topRowEnd(sheet: CertificateSheet): number {
  const look = NIGHT_LOOKS[sheet.course];
  const lockH = look.lockupW * NIGHT_LOCKUP_RATIO[sheet.course];
  return sheet.heroes ? L.top + lockH + 16 + 11.5 * normal("monob") : L.top + lockH;
}

/* The parts of a page that do not depend on what the holder did: the
 * ground, the lockup, the eyebrow, and the seal with its line (and the
 * Provider Member badge). */
function drawFrame(pen: Pen, sheet: CertificateSheet, ground: string, eyebrow: string, accreditations: AccreditationScheme[]) {
  const heroes = !!sheet.heroes;
  const look = NIGHT_LOOKS[sheet.course];
  pen.doc.addImage(ground, "JPEG", 0, 0, SHEET_W, SHEET_H, undefined, "FAST");

  const lockH = look.lockupW * NIGHT_LOCKUP_RATIO[sheet.course];
  pen.image(NIGHT_LOCKUPS[sheet.course], L.left, L.top, look.lockupW, lockH);

  /* the eyebrow: right of the lockup and level with it, or under it on
     Cyber Heroes. Right-aligned by hand: jsPDF leaves letter spacing out
     when it aligns. */
  const label = eyebrow.toUpperCase();
  const spacing = 0.34 * 11.5;
  const lineH = 11.5 * normal("monob");
  pen.set("monob", 11.5, C.eyebrow);
  if (heroes) {
    pen.text(label, L.left, pen.baseline(L.top + lockH + 16, lineH), spacing);
  } else {
    pen.text(label, L.wide - pen.width(label, spacing, true), pen.baseline(L.top + lockH / 2 - lineH / 2, lineH), spacing);
  }

  /* the seal on its disc (the disc and its glow are in the ground) and its
     line; with the accreditation switch off the disc stays empty */
  const a = accreditations[0];
  if (!a) return;
  const s = heroes ? L.heroesSeal : L.seal;
  if (a.logo) pen.image({ png: a.logo.png, w: a.logo.w, h: a.logo.h }, s.x, s.y, s.size, s.size);
  pen.set("sg", 11, C.sealLine);
  const lines = pen.wrap(accreditationLine(a), s.lineW);
  const lh = 11 * normal("sg");
  lines.forEach((l, i) => pen.text(l, s.lineX - pen.width(l) / 2, pen.baseline(s.lineTop + i * lh, lh)));
  if (look.providerMember && !heroes) {
    const h = 50;
    const w = (PROVIDER_MEMBER.w / PROVIDER_MEMBER.h) * h;
    pen.image(PROVIDER_MEMBER, s.lineX - w / 2, s.lineTop + lines.length * lh + 22, w, h);
  }
}

/* What the holder did: "This certifies that", the name, the foil rule,
 * the company, "has completed" and the course (or the rank), the summary
 * and the chips, centred between the top row and the foot as the mock-up's
 * auto margins centre them. */
function drawBody(pen: Pen, sheet: CertificateSheet) {
  const heroes = !!sheet.heroes;
  const topEnd = topRowEnd(sheet);
  const room = (heroes ? L.heroesRight : L.right) - L.left;

  /* measure everything first */
  const preH = 17 * normal("sg");
  const name = holderLayout(pen, sheet.holder, heroes, room);
  const nameLineH = name.size * (heroes ? 1.08 : 1.04);

  let ofLines: string[] = [];
  let ofSize = 17;
  if (sheet.of) {
    ofSize = pen.fit("sg", `of ${sheet.of}`, 17, 12, room);
    pen.set("sg", ofSize, C.pre);
    ofLines = pen.wrap(`of ${sheet.of}`, room).slice(0, 2);
  }
  const ofLineH = ofSize * normal("sg");

  const didH = 25 * normal("sgb");
  pen.set("sg", 14, C.summary);
  const summary = pen.wrap(sheet.summary, heroes ? 440 : 620);
  const sumLineH = 14 * 1.55;

  const chips = (sheet.chips ?? []).map((c) => c.toUpperCase());
  const chipSpacing = 1.2;
  pen.set("monob", 10, C.eyebrow);
  const chipW = chips.map((c) => pen.width(c, chipSpacing, true) + 22);
  const chipRows: number[][] = [];
  let rowW = 0;
  chipW.forEach((w, i) => {
    if (!chipRows.length || rowW + 7 + w > room) {
      chipRows.push([i]);
      rowW = w;
    } else {
      chipRows[chipRows.length - 1].push(i);
      rowW += 7 + w;
    }
  });
  const chipH = 10 * normal("monob") + 12;

  const height =
    preH +
    4 +
    name.lines.length * nameLineH +
    17 +
    (ofLines.length ? 12 + ofLines.length * ofLineH : 0) +
    20 +
    didH +
    10 +
    summary.length * sumLineH +
    (chipRows.length ? 14 + chipRows.length * chipH + (chipRows.length - 1) * 7 : 0);
  let y = topEnd + Math.max(20, (L.footTop - topEnd - height) / 2);

  pen.set("sg", 17, C.pre);
  pen.text("This certifies that", L.left, pen.baseline(y, preH));
  y += preH + 4;

  pen.set(heroes ? "fredoka" : "sgb", name.size, heroes ? C.heroName : C.white);
  for (const line of name.lines) {
    pen.text(line, L.left, pen.baseline(y, nameLineH), heroes ? 0 : -0.02 * name.size);
    y += nameLineH;
  }

  y += 14;
  pen.image(FOIL_RULE, L.left, y, 360, 3);
  y += 3;

  if (ofLines.length) {
    y += 12;
    pen.set("sg", ofSize, C.pre);
    for (const line of ofLines) {
      pen.text(line, L.left, pen.baseline(y, ofLineH));
      y += ofLineH;
    }
  }

  y += 20;
  const lead = heroes ? "for achieving the rank of" : "has completed";
  const strong = heroes ? sheet.heroes!.rank : sheet.courseName;
  pen.set("sgb", 25, C.white);
  const base = pen.baseline(y, didH);
  pen.set("sg", 18, C.did);
  pen.text(lead, L.left, base);
  const leadW = pen.width(`${lead} `);
  pen.set("sgb", 25, C.white);
  pen.text(strong, L.left + leadW + 4, base);
  y += didH + 10;

  pen.set("sg", 14, C.summary);
  for (const line of summary) {
    pen.text(line, L.left, pen.baseline(y, sumLineH));
    y += sumLineH;
  }

  if (chipRows.length) {
    y += 14;
    pen.doc.setDrawColor(C.chipLine);
    pen.doc.setLineWidth(K);
    for (const row of chipRows) {
      let x = L.left;
      for (const i of row) {
        pen.doc.roundedRect((x + 0.5) * K, (y + 0.5) * K, (chipW[i] - 1) * K, (chipH - 1) * K, 6 * K, 6 * K, "S");
        pen.set("monob", 10, C.eyebrow);
        pen.text(chips[i], x + 11, pen.baseline(y + 6, 10 * normal("monob")), chipSpacing);
        x += chipW[i] + 7;
      }
      y += chipH + 7;
    }
  }
}

/* The foot: the facts, the serial last, and the signature. The facts
 * close up, then shrink, before they would ever reach the signature; on
 * Cyber Heroes the signature follows the facts and stays clear of the
 * medal. */
function drawFoot(pen: Pen, sheet: CertificateSheet) {
  const heroes = !!sheet.heroes;
  const sigLeft = L.wide - L.sigW;
  const room = heroes ? L.heroesSeal.boxLeft - 16 - L.sigW - 44 - L.left : sigLeft - 40 - L.left;

  let gap = heroes ? 22 : 24;
  let scale = 1;
  const measure = () => {
    const cols = sheet.facts.map((f) => {
      pen.set("mono", 9.5 * scale, C.label);
      const lw = pen.width(f.label.toUpperCase(), 1.9 * scale, true);
      pen.set("sg6", 14.5 * scale, C.white);
      return Math.max(lw, pen.width(f.value));
    });
    return { cols, total: cols.reduce((a, b) => a + b, 0) + gap * Math.max(0, cols.length - 1) };
  };
  let m = measure();
  if (m.total > room) {
    gap = 14;
    m = measure();
  }
  if (m.total > room) {
    scale = Math.max(0.7, room / m.total);
    m = measure();
  }

  let x = L.left;
  sheet.facts.forEach((f, i) => {
    pen.set("mono", 9.5 * scale, C.label);
    pen.text(f.label.toUpperCase(), x, pen.baseline(L.factsTop, 13), 1.9 * scale);
    pen.set("sg6", 14.5 * scale, C.white);
    pen.text(f.value, x, pen.baseline(L.factsTop + 17, 18));
    x += m.cols[i] + gap;
  });

  const sx = heroes ? x - gap + 44 : sigLeft;
  pen.image(SIGNATURE, sx + SIGNATURE_BOX.dx, L.sigLineY + SIGNATURE_BOX.dy, SIGNATURE_BOX.w, SIGNATURE_BOX.h);
  pen.doc.setFillColor(C.sigLine);
  pen.doc.rect(sx * K, L.sigLineY * K, L.sigW * K, K, "F");
  pen.set("sg6", 12.5, C.white);
  pen.text(NIGHT_SIGNATORY.name, sx, pen.baseline(706, 12.5 * normal("sg6")));
  pen.set("sg", 11.5, C.pre);
  pen.text(NIGHT_SIGNATORY.title, sx, pen.baseline(722, 11.5 * normal("sg")));
}

/* The second page: every module passed, numbered, in two columns (three
 * past thirty), with the holder, the course and the serial so it is never
 * read alone. */
function drawListed(pen: Pen, sheet: CertificateSheet) {
  const listed = sheet.listed!;
  const room = L.right - L.left;
  const title = `${sheet.holder}, ${sheet.courseName}`;
  const size = pen.fit("sgb", title, 30, 16, room, -0.02);
  pen.set("sgb", size, C.white);
  pen.text(title, L.left, 196, -0.02 * size);
  pen.image(FOIL_RULE, L.left, 212, 360, 3);
  const serial = sheet.facts.find((f) => f.label === "Serial")?.value;
  pen.set("sg", 14, C.pre);
  pen.text(`The modules on certificate${serial ? ` ${serial}` : ""}, as passed when the course was completed.`, L.left, 244);

  const items = listed.items;
  const cols = items.length > 30 ? 3 : 2;
  const rows = Math.ceil(items.length / cols);
  const top = 268;
  const lineH = Math.min(24, (636 - top) / Math.max(rows, 1));
  const size2 = lineH < 17 ? 10.5 : 13;
  const colW = room / cols;
  items.forEach((t, i) => {
    const cx = L.left + Math.floor(i / rows) * colW;
    const cy = top + (i % rows) * lineH;
    pen.set("monob", size2 - 1, C.eyebrow);
    pen.text(String(i + 1).padStart(2, "0"), cx, pen.baseline(cy, lineH));
    pen.set("sg", size2, C.sealLine);
    const line = pen.wrap(t, colW - 34);
    pen.text(line.length > 1 ? `${line[0].replace(/[\s,;:]+$/, "")}...` : line[0], cx + 24, pen.baseline(cy, lineH));
  });
}
