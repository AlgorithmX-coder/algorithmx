/* A Word document (or template, or a PDF made from one) as a file in the
 * simulator's file system. The document travels as JSON behind a marker;
 * File Explorer shows a believable size for it. Pure. */

import { emptyDoc, finalText, index, paraOf, type WDoc } from "./doc";

export const DOCX_APP = "practice-word";
export const PDF_APP = "practice-pdf";

export function isDocContent(content: string | undefined): boolean {
  return !!content && content.startsWith(`{"app":"${DOCX_APP}"`);
}
export function isPdfContent(content: string | undefined): boolean {
  return !!content && content.startsWith(`{"app":"${PDF_APP}"`);
}

export function writeDoc(doc: WDoc): string {
  return JSON.stringify({ app: DOCX_APP, v: 1, doc });
}

export function readDoc(content: string | undefined): WDoc | null {
  if (!isDocContent(content)) return null;
  try {
    const data = JSON.parse(content!) as { doc: WDoc };
    if (data.doc?.v === 1 && Array.isArray(data.doc.blocks)) return data.doc;
  } catch {
    /* unreadable */
  }
  return null;
}

/** A PDF made from a document: the pages as they printed, and where from. */
export interface PdfFile {
  app: typeof PDF_APP;
  v: 1;
  /** The document it was made from (a path), and whether that had unsaved changes. */
  from: string | null;
  fromName: string;
  unsaved: boolean;
  at: number;
  doc: WDoc;
}

export function writePdf(doc: WDoc, from: string | null, fromName: string, unsaved: boolean, at: number): string {
  // A PDF holds the document as it reads: tracked changes shown as made,
  // comments and placeholders' prompts left out of the print.
  return JSON.stringify({ app: PDF_APP, v: 1, from, fromName, unsaved, at, doc } satisfies PdfFile);
}

export function readPdf(content: string | undefined): PdfFile | null {
  if (!isPdfContent(content)) return null;
  try {
    const data = JSON.parse(content!) as PdfFile;
    if (data.doc?.v === 1) return data;
  } catch {
    /* unreadable */
  }
  return null;
}

/** The text of a PDF (one paragraph a line), for checks and the viewer's search. */
export function pdfText(content: string | undefined): string | null {
  const pdf = readPdf(content);
  if (!pdf) return null;
  return docPlainText(pdf.doc);
}

export function docPlainText(doc: WDoc): string {
  const ix = index(doc);
  return ix.order
    .filter((id) => ix.where.get(id)!.zone === "body")
    .map((id) => finalText(paraOf(doc, id)!))
    .join("\n");
}

/** A believable .docx size in bytes. */
export function docxBytes(content: string): number {
  return Math.round(11_900 + content.length * 0.12);
}
export function pdfBytes(content: string): number {
  return Math.round(38_400 + content.length * 0.3);
}

export function blankDoc(): WDoc {
  return emptyDoc();
}
