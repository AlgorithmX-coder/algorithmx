"use client";

/* A document as it prints: every page, read-only, with its header and
 * footer, tracked changes shown as made and no comments. Used by File >
 * Print and by Edge's PDF viewer (a PDF made by Word holds the document). */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { listLabels, type Block, type WDoc } from "./doc";
import { PAGE_GAP, ParaView, pageBox } from "./Page";
import { WI } from "./wdIcons";

const noAuthor = () => 0;

export function DocPages({ doc, scale = 1, maxPages, sim, onPages }: { doc: WDoc; scale?: number; maxPages?: number; sim?: string; onPages?: (n: number) => void }) {
  const box = pageBox(doc);
  const flowRef = useRef<HTMLDivElement>(null);
  const [spacers, setSpacers] = useState<Record<string, number>>({});
  const [pages, setPages] = useState(1);
  const labels = useMemo(() => listLabels(doc), [doc]);
  useEffect(() => onPages?.(pages), [pages, onPages]);

  useLayoutEffect(() => {
    const flow = flowRef.current;
    if (!flow) return;
    const { h, m } = box;
    const top = (i: number) => i * (h + PAGE_GAP) + m.t;
    const bottom = (i: number) => i * (h + PAGE_GAP) + h - m.b;
    let page = 0;
    let y = top(0);
    let forceNew = false;
    const next: Record<string, number> = {};
    for (const el of Array.from(flow.children) as HTMLElement[]) {
      const bid = el.dataset.b;
      if (!bid) continue;
      if (el.dataset.kind === "break") {
        forceNew = true;
        continue;
      }
      const hgt = el.offsetHeight;
      if (forceNew || (y + hgt > bottom(page) && y > top(page) + 1)) {
        page++;
        next[bid] = top(page) - y;
        y = top(page);
        forceNew = false;
      }
      y += hgt;
    }
    setPages((p) => (p === page + 1 ? p : page + 1));
    setSpacers((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  });

  const shown = maxPages ? Math.min(pages, maxPages) : pages;
  const totalH = shown * box.h + (shown - 1) * PAGE_GAP;
  const block = (b: Block) => {
    const sp = spacers[b.id] ? { marginTop: spacers[b.id] } : undefined;
    if (b.kind === "p")
      return (
        <div key={b.id} data-b={b.id} data-kind="p" style={sp}>
          <ParaView p={b} label={labels.get(b.id)} spellKey="" markup="none" author={noAuthor} dataP={false} />
        </div>
      );
    if (b.kind === "table")
      return (
        <div key={b.id} data-b={b.id} data-kind="table" style={sp} className="wd-tablewrap">
          <table className="wd-table" data-header={b.header || undefined}>
            <tbody>
              {b.rows.map((row, r) => (
                <tr key={row[0]?.id ?? r}>
                  {row.map((cell) => (
                    <td key={cell.id} style={{ width: `${100 / row.length}%` }}>
                      <ParaView p={cell} spellKey="" markup="none" author={noAuthor} dataP={false} cell />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    if (b.kind === "pic")
      return (
        <div key={b.id} data-b={b.id} data-kind="pic" style={sp} className="wd-picwrap">
          <div className="wd-pic" style={{ width: b.w, height: b.h }}>
            {WI.picture(40)}
            <span>{b.name}</span>
          </div>
        </div>
      );
    return <div key={b.id} data-b={b.id} data-kind="break" style={sp} className="wd-brk" />;
  };
  const hf = (zone: "header" | "footer", pageNo: number) => (
    <div className="wd-hf" style={{ left: box.m.l, width: box.w - box.m.l - box.m.r }}>
      {doc[zone].map((p) => (
        <ParaView key={p.id} p={p} spellKey="" markup="none" author={noAuthor} pageNo={pageNo} pages={pages} dataP={false} />
      ))}
    </div>
  );

  return (
    <div className="wd-print" data-sim={sim} style={{ width: box.w * scale, height: totalH * scale }}>
      <div className="wd-print-inner" style={{ width: box.w, height: totalH, transform: `scale(${scale})` }}>
        {Array.from({ length: shown }, (_, i) => (
          <div key={i} className="wd-sheet" data-page={i + 1} style={{ top: i * (box.h + PAGE_GAP), width: box.w, height: box.h }}>
            <div className="wd-hf-slot wd-hf-top" style={{ height: box.m.t }}>
              {hf("header", i + 1)}
            </div>
            <div className="wd-hf-slot wd-hf-bottom" style={{ height: box.m.b }}>
              {hf("footer", i + 1)}
            </div>
          </div>
        ))}
        <div ref={flowRef} className="wd-flow wd-printflow" style={{ left: box.m.l, width: box.w - box.m.l - box.m.r, top: 0, paddingTop: box.m.t }}>
          {doc.blocks.map(block)}
        </div>
      </div>
    </div>
  );
}

