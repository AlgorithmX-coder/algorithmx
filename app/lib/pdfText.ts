/* The words a jsPDF document draws, for tests.
 *
 * The certificate embeds its typefaces (certificateSheet.ts), and jsPDF
 * writes text in an embedded face as glyph numbers, with a map from glyph
 * to character for each face (its ToUnicode CMap) so that readers can
 * still copy and search the text. This reads those maps and the pages'
 * text operators back into plain words, one line per text operator, so a
 * test can ask whether a name, a date or a serial is on the paper. It
 * reads what jsPDF writes (uncompressed, Tj operators); it is not a
 * general PDF reader. */

export function pdfText(bytes: ArrayBuffer | Uint8Array): string {
  const s = Buffer.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)).toString("latin1");

  const objects = new Map<string, string>();
  for (const m of s.matchAll(/(\d+) 0 obj\s([\s\S]*?)endobj/g)) objects.set(m[1], m[2]);

  /* each embedded face's glyph-to-character map, by object number */
  const cmaps = new Map<string, Map<string, string>>();
  const cmapOf = (id: string): Map<string, string> => {
    let map = cmaps.get(id);
    if (map) return map;
    map = new Map();
    const body = objects.get(id) ?? "";
    for (const block of body.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
      for (const p of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
        const hex = p[2];
        let text = "";
        for (let i = 0; i < hex.length; i += 4) text += String.fromCharCode(parseInt(hex.slice(i, i + 4), 16));
        map.set(p[1].toLowerCase().padStart(4, "0"), text);
      }
    }
    cmaps.set(id, map);
    return map;
  };

  /* resource name (F15) to that face's map, or null for a standard face */
  const faces = new Map<string, Map<string, string> | null>();
  for (const dict of s.matchAll(/\/Font\s*<<([\s\S]*?)>>/g)) {
    for (const f of dict[1].matchAll(/\/(F\d+)\s+(\d+) 0 R/g)) {
      const font = objects.get(f[2]) ?? "";
      const uni = font.match(/\/ToUnicode (\d+) 0 R/);
      faces.set(f[1], uni ? cmapOf(uni[1]) : null);
    }
  }

  const lines: string[] = [];
  for (const stream of s.matchAll(/stream\r?\n([\s\S]*?)endstream/g)) {
    let face: Map<string, string> | null = null;
    for (const op of stream[1].matchAll(/\/(F\d+) [\d.]+ Tf|<([0-9a-fA-F]*)> Tj|\(((?:\\.|[^\\)])*)\) Tj/g)) {
      if (op[1]) face = faces.get(op[1]) ?? null;
      else if (op[2] !== undefined) {
        let text = "";
        for (let i = 0; i < op[2].length; i += 4) text += face?.get(op[2].slice(i, i + 4).toLowerCase()) ?? "";
        lines.push(text);
      } else if (op[3] !== undefined) lines.push(op[3].replace(/\\(.)/g, "$1"));
    }
  }
  return lines.join("\n");
}
