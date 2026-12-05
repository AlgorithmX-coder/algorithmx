/* Which app opens a file from an email, by extension. Text files open in
 * Notepad, workbooks in Excel, documents in Word; everything else shows
 * Outlook's previewer. A new app registers here:
 *   registerOpenWith("pdf", (f, api) => ...);
 * and nothing else in Outlook needs to change. */

export interface OpenFile {
  name: string;
  content?: string;
  bytes?: number;
  preview?: string;
}

export interface OpenApi {
  /** Open text in Notepad (a temporary copy, as Windows does). */
  notepad(name: string, text: string): void;
  /** Open a workbook in Excel (a temporary copy, in Protected View). */
  excel(name: string, content: string | undefined): void;
  /** Open a document in Word (a temporary copy, in Protected View). */
  word(name: string, content: string | undefined): void;
  /** Open a PDF or a picture in Microsoft Edge (a copy in Downloads, as a
   *  browser keeps what it opens). */
  edge(name: string, content: string | undefined): void;
  /** Show Outlook's own previewer. */
  preview(): void;
}

export type Opener = (file: OpenFile, api: OpenApi) => void;

const REGISTRY: Record<string, Opener> = {
  txt: (f, api) => api.notepad(f.name, f.content ?? ""),
  xlsx: (f, api) => api.excel(f.name, f.content),
  csv: (f, api) => api.excel(f.name, f.content),
  docx: (f, api) => api.word(f.name, f.content),
  dotx: (f, api) => api.word(f.name, f.content),
  pdf: (f, api) => api.edge(f.name, f.content),
  /* a photo of a receipt or a ticket; a picture with nothing to show stays in the previewer */
  jpg: (f, api) => (f.content?.startsWith('{"app":"practice-paper"') ? api.edge(f.name, f.content) : api.preview()),
};

/** The app an attachment opens in, for the "Open in ..." button. */
export function appNameFor(name: string): string {
  const e = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
  return e === "xlsx" || e === "csv" ? "Excel" : e === "docx" || e === "dotx" ? "Word" : e === "pdf" || e === "jpg" ? "Microsoft Edge" : "Notepad";
}

export function registerOpenWith(ext: string, fn: Opener) {
  REGISTRY[ext.toLowerCase()] = fn;
}

export function openerFor(name: string): Opener | undefined {
  const i = name.lastIndexOf(".");
  return i > 0 ? REGISTRY[name.slice(i + 1).toLowerCase()] : undefined;
}
