/* Which app opens a file from an email, by extension. Today only text files
 * have a real app (Notepad); everything else shows Outlook's previewer.
 * When the Word and Excel copies arrive, register them here:
 *   registerOpenWith("docx", (f, api) => api.app("word", f));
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
  /** Show Outlook's own previewer. */
  preview(): void;
}

export type Opener = (file: OpenFile, api: OpenApi) => void;

const REGISTRY: Record<string, Opener> = {
  txt: (f, api) => api.notepad(f.name, f.content ?? ""),
};

export function registerOpenWith(ext: string, fn: Opener) {
  REGISTRY[ext.toLowerCase()] = fn;
}

export function openerFor(name: string): Opener | undefined {
  const i = name.lastIndexOf(".");
  return i > 0 ? REGISTRY[name.slice(i + 1).toLowerCase()] : undefined;
}
