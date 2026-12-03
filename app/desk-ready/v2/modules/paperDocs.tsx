"use client";

import type { PaperDoc } from "../shell/types";

/* Paperwork on the learner's desk: a supplier's delivery note, the way they
 * really arrive with a delivery (the supplier's name at the top, the note
 * number and date, what was ordered and what came off the lorry, and the
 * warehouse's initials where it was signed for). Drawn in plain HTML so it
 * reads at the rail's size and larger in "Look closer". */

export interface DeliveryNoteData {
  supplier: string;
  /** The supplier's address line, under its name. */
  from: string;
  dn: string;
  date: string;
  order: string;
  item: string;
  ordered: number;
  delivered: number;
  /** Initials of whoever signed for it. */
  signed: string;
}

export function DeliveryNote({ d }: { d: DeliveryNoteData }) {
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <div style={{ borderBottom: "1.5px solid #1d2026", paddingBottom: 5, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: "0.78em", letterSpacing: "0.1em", color: "#4a4f57" }}>DELIVERY NOTE</div>
        <div style={{ fontWeight: 800, fontSize: "1.05em", letterSpacing: "0.02em", overflowWrap: "anywhere" }}>{d.supplier.toUpperCase()}</div>
        <div style={{ fontSize: "0.82em", color: "#4a4f57" }}>{d.from}</div>
      </div>
      <div style={{ display: "grid", gap: 1 }}>
        <span style={{ whiteSpace: "nowrap" }}>
          Note no. <b>{d.dn}</b>
        </span>
        <span style={{ whiteSpace: "nowrap" }}>
          Date <b>{d.date}</b>
        </span>
        <span style={{ fontSize: "0.86em", color: "#4a4f57" }}>To Northfield Supplies, your order {d.order}</span>
      </div>
      <table style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontSize: "0.95em" }}>
        <colgroup>
          <col style={{ width: "46%" }} />
          <col style={{ width: "27%" }} />
          <col style={{ width: "27%" }} />
        </colgroup>
        <thead>
          <tr style={{ borderBottom: "1px solid #8a8f98", textAlign: "left" }}>
            <th style={{ fontWeight: 700, padding: "2px 0" }}>Item</th>
            <th style={{ fontWeight: 700, padding: "2px 4px", textAlign: "right" }}>Qty ordered</th>
            <th style={{ fontWeight: 700, padding: "2px 0", textAlign: "right" }}>Qty delivered</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ padding: "3px 0" }}>{d.item}</td>
            <td style={{ padding: "3px 4px", textAlign: "right" }}>{d.ordered}</td>
            <td style={{ padding: "3px 0", textAlign: "right" }}>{d.delivered}</td>
          </tr>
        </tbody>
      </table>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: "0.86em", color: "#4a4f57", borderTop: "1px dashed #b9b3a3", paddingTop: 4 }}>
        <span>Received in good order</span>
        <span style={{ fontFamily: "'Segoe Script', 'Bradley Hand', cursive", fontSize: "1.25em", color: "#1f3a93" }}>{d.signed}</span>
      </div>
    </div>
  );
}

export const notePaper = (d: DeliveryNoteData): PaperDoc => ({ label: d.dn, title: `Delivery note ${d.dn} from ${d.supplier}`, body: <DeliveryNote d={d} /> });
