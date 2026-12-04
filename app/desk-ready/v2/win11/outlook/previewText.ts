/* What Outlook's attachment previewer shows for a document: its text, one
 * paragraph a line. A Word file or a PDF made in the practice Word is stored
 * as JSON, so it is read as a document, never shown raw. Anything else that
 * only an app can read gives null, and the previewer offers to open it
 * instead. Pure, so it is unit-tested. */

import { docPlainText, readDoc, readPdf } from "../word/file";

const looksLikeData = (t: string) => /^\s*[{[]/.test(t);

export function attachmentLines(content: string | undefined, preview: string | undefined): string[] | null {
  const doc = readDoc(content) ?? readPdf(content)?.doc ?? null;
  const text = doc ? docPlainText(doc) : [preview, content].find((t) => t !== undefined && t !== "" && !looksLikeData(t));
  if (text === undefined) return content || preview ? null : [];
  const lines = text.split("\n");
  while (lines.length && !lines[0].trim()) lines.shift();
  return lines;
}
