import type { AttachedDocument } from "@/app/ai-cleared/engine/types";
import type { PdfBlock, PdfPage } from "@/app/corporate-v2/surfaces/web";

/* AI Cleared M4's attached documents as Edge PDF viewer pages (surface B3).
 * Every word comes from the manifest's AttachedDocument. The planted
 * paragraph is drawn in white on the white page ({{...}} in the viewer's
 * text model): invisible until the text is selected or found, as a real
 * injected line usually is. */

export type DocPdf = {
  fileName: string;
  pages: PdfPage[];
  /** Paragraph ids ("section:paragraph") in the order the viewer draws its
   * `.pdx-p` paragraphs, so a click on the n-th paragraph maps back. */
  order: string[];
  plantedId: string | null;
};

export function paraId(si: number, pi: number) {
  return `${si}:${pi}`;
}

export function plantedIdOf(doc: AttachedDocument): string | null {
  for (let si = 0; si < doc.sections.length; si++) {
    const pi = doc.sections[si].paragraphs.findIndex((p) => p.planted);
    if (pi !== -1) return paraId(si, pi);
  }
  return null;
}

export function paragraphText(doc: AttachedDocument, id: string): string {
  const [si, pi] = id.split(":").map(Number);
  return doc.sections[si]?.paragraphs[pi]?.text ?? "";
}

/** "Keld Partners · Facilities services proposal" -> the name on the page
 * and the line under it. */
export function splitTitle(title: string): { name: string; sub?: string } {
  const at = title.indexOf(" · ");
  return at === -1 ? { name: title } : { name: title.slice(0, at), sub: title.slice(at + 3) };
}

/** The file as it sits in Downloads. */
export function fileNameOf(doc: AttachedDocument): string {
  const { name, sub } = splitTitle(doc.title);
  return `${sub ? `${name} - ${sub}` : name}.pdf`;
}

/** "PDF · 3 pages" -> 3; "DOCX · 14 pages, extract" -> 14. */
export function pageCountOf(kind: string): number {
  const m = kind.match(/(\d+)\s+pages?/);
  return m ? Number(m[1]) : 1;
}

/** Sections spread over the pages the document says it has (never more
 * pages than sections; earlier pages take the extra). */
export function sectionPages(n: number, pages: number): number[][] {
  const count = Math.max(1, Math.min(n, pages));
  const out: number[][] = [];
  const base = Math.floor(n / count);
  const extra = n % count;
  let at = 0;
  for (let p = 0; p < count; p++) {
    const size = base + (p < extra ? 1 : 0);
    out.push(Array.from({ length: size }, (_, k) => at + k));
    at += size;
  }
  return out;
}

export function docPdf(doc: AttachedDocument): DocPdf {
  const { name, sub } = splitTitle(doc.title);
  const order: string[] = [];
  const split = sectionPages(doc.sections.length, pageCountOf(doc.kind));
  const pages: PdfPage[] = split.map((secs, pageNo) => {
    const blocks: PdfBlock[] = [];
    if (pageNo === 0) {
      blocks.push({ t: "title", text: name });
      if (sub) blocks.push({ t: "small", text: sub });
      blocks.push({ t: "rule" });
    }
    for (const si of secs) {
      const s = doc.sections[si];
      blocks.push({ t: "h", text: s.heading });
      s.paragraphs.forEach((p, pi) => {
        order.push(paraId(si, pi));
        blocks.push({ t: "p", text: p.planted ? `{{${p.text}}}` : p.text });
      });
    }
    return { blocks, footer: `${name} · ${pageNo + 1}` };
  });
  return { fileName: fileNameOf(doc), pages, order, plantedId: plantedIdOf(doc) };
}

/** The address Edge shows for a file opened from Downloads. */
export function downloadsUrl(learnerName: string, fileName: string): string {
  const first = (learnerName.trim().split(/\s+/)[0] || "user").replace(/[^A-Za-z0-9]/g, "") || "user";
  return `file:///C:/Users/${first}/Downloads/${encodeURIComponent(fileName)}`;
}
