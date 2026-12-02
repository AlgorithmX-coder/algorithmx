/* A workbook as a file in the simulator's file system. An .xlsx holds the
 * workbook as JSON behind a marker (File Explorer shows a believable size
 * for it); a .csv holds plain comma-separated text, as a real one does.
 * Pure. */

import { parseRange } from "./addr";
import { compute, displayText, newWorkbook, typeMany, usedSize, type Workbook } from "./workbook";
import { serialFromYmd } from "./values";

export const XLSX_APP = "practice-excel";

export function isWorkbookContent(content: string | undefined): boolean {
  return !!content && content.startsWith(`{"app":"${XLSX_APP}"`);
}

export function writeWorkbook(wb: Workbook): string {
  return JSON.stringify({ app: XLSX_APP, v: 1, wb });
}

/** A believable .xlsx size in bytes for a workbook's content. */
export function xlsxBytes(content: string): number {
  return Math.round(8_704 + content.length * 0.22);
}

const BUILD_DAY = serialFromYmd(2026, 11, 30);

/** Parse CSV text (quotes, doubled quotes, commas and new lines inside quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let q = false;
  const t = text.replace(/\r\n/g, "\n");
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"') {
        if (t[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = false;
      } else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(cur);
      cur = "";
    } else if (ch === "\n") {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else cur += ch;
  }
  if (cur !== "" || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

/** Type a grid of text into a sheet, as if by hand. */
export function typeRows(wb: Workbook, si: number, rows: (string | number | null | undefined)[][], at = { r: 0, c: 0 }, today = BUILD_DAY): Workbook {
  const entries: [{ r: number; c: number }, string][] = [];
  rows.forEach((row, i) =>
    row.forEach((v, j) => {
      if (v === null || v === undefined || v === "") return;
      entries.push([{ r: at.r + i, c: at.c + j }, String(v)]);
    }),
  );
  return typeMany(wb, si, entries, today);
}

/** Open a file's content as a workbook. Empty or unreadable content gives
 * a fresh workbook with one sheet (named after a .csv file, as Excel does). */
export function readWorkbook(name: string, content: string | undefined, today = BUILD_DAY): { wb: Workbook; format: "xlsx" | "csv" } {
  const ext = name.toLowerCase().split(".").pop();
  if (ext === "csv") {
    const base = name.replace(/\.csv$/i, "").slice(0, 31).replace(/[:\\/?*[\]]/g, "_") || "Sheet1";
    const wb = newWorkbook([base]);
    return { wb: typeRows(wb, 0, parseCsv(content ?? ""), { r: 0, c: 0 }, today), format: "csv" };
  }
  if (isWorkbookContent(content)) {
    try {
      const data = JSON.parse(content!) as { v: number; wb: Workbook };
      if (data.wb?.v === 1 && Array.isArray(data.wb.sheets) && data.wb.sheets.length) return { wb: data.wb, format: "xlsx" };
    } catch {
      /* fall through */
    }
  }
  return { wb: newWorkbook(), format: "xlsx" };
}

/** The active sheet as CSV (what Save As CSV writes). */
export function csvOf(wb: Workbook, today: number): string {
  const si = wb.active;
  const sh = wb.sheets[si];
  const comp = compute(wb, today);
  const used = usedSize(sh);
  const lines: string[] = [];
  for (let r = 0; r < used.rows; r++) {
    const cells: string[] = [];
    for (let c = 0; c < used.cols; c++) {
      const t = displayText(wb, comp, si, r, c);
      cells.push(/[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t);
    }
    lines.push(cells.join(","));
  }
  return lines.join("\r\n");
}

/** The first rows of the first sheet as text, for Outlook's previewer. */
export function previewRows(content: string | undefined, name: string, maxRows = 14, maxCols = 8): string[][] | null {
  if (!content) return null;
  const { wb } = readWorkbook(name, content);
  const sh = wb.sheets[0];
  const used = usedSize(sh);
  if (!used.rows) return [[""]];
  const comp = compute(wb, BUILD_DAY);
  const out: string[][] = [];
  for (let r = 0; r < Math.min(used.rows, maxRows); r++) {
    const row: string[] = [];
    for (let c = 0; c < Math.min(used.cols, maxCols); c++) row.push(displayText(wb, comp, 0, r, c));
    out.push(row);
  }
  return out;
}

export { parseRange };
