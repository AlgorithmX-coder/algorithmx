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
          <col style={{ width: "36%" }} />
          <col style={{ width: "32%" }} />
          <col style={{ width: "32%" }} />
        </colgroup>
        <thead>
          <tr style={{ borderBottom: "1px solid #8a8f98", textAlign: "left" }}>
            <th style={{ fontWeight: 700, padding: "2px 0" }}>Item</th>
            <th style={{ fontWeight: 700, padding: "2px 0 2px 8px", textAlign: "right", fontSize: "0.92em" }}>Qty ordered</th>
            <th style={{ fontWeight: 700, padding: "2px 0 2px 8px", textAlign: "right", fontSize: "0.92em" }}>Qty delivered</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ padding: "3px 0" }}>{d.item}</td>
            <td style={{ padding: "3px 0 3px 8px", textAlign: "right" }}>{d.ordered}</td>
            <td style={{ padding: "3px 0 3px 8px", textAlign: "right" }}>{d.delivered}</td>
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

/* Northfield's own copy of a customer's order: the paper a sales sheet is
 * typed from, and the place to check a number that looks wrong. */
export interface OrderFormData {
  order: string;
  date: string;
  customer: string;
  lines: { item: string; qty: number; price: string; total: string }[];
  total: string;
}

export function OrderForm({ d }: { d: OrderFormData }) {
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <div style={{ borderBottom: "1.5px solid #1d2026", paddingBottom: 5, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: "0.78em", letterSpacing: "0.1em", color: "#4a4f57" }}>ORDER FORM, OFFICE COPY</div>
        <div style={{ fontWeight: 800, fontSize: "1.05em", letterSpacing: "0.02em" }}>NORTHFIELD SUPPLIES</div>
        <div style={{ fontSize: "0.82em", color: "#4a4f57" }}>Unit 2, Abbey Trade Park, Leicester</div>
      </div>
      <div style={{ display: "grid", gap: 1 }}>
        <span style={{ whiteSpace: "nowrap" }}>
          Order no. <b>{d.order}</b>
        </span>
        <span style={{ whiteSpace: "nowrap" }}>
          Date <b>{d.date}</b>
        </span>
        <span style={{ fontSize: "0.86em", color: "#4a4f57" }}>Customer: {d.customer}</span>
      </div>
      <table style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontSize: "0.95em" }}>
        <colgroup>
          <col style={{ width: "56%" }} />
          <col style={{ width: "12%" }} />
          <col style={{ width: "32%" }} />
        </colgroup>
        <thead>
          <tr style={{ borderBottom: "1px solid #8a8f98", textAlign: "left" }}>
            <th style={{ fontWeight: 700, padding: "2px 0" }}>Item</th>
            <th style={{ fontWeight: 700, padding: "2px 4px", textAlign: "right" }}>Qty</th>
            <th style={{ fontWeight: 700, padding: "2px 0", textAlign: "right" }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {d.lines.map((l) => (
            <tr key={l.item}>
              <td style={{ padding: "3px 0", verticalAlign: "top" }}>
                {l.item}
                <div style={{ fontSize: "0.82em", color: "#4a4f57" }}>{l.price} each</div>
              </td>
              <td style={{ padding: "3px 4px", textAlign: "right", verticalAlign: "top" }}>{l.qty}</td>
              <td style={{ padding: "3px 0", textAlign: "right", verticalAlign: "top" }}>{l.total}</td>
            </tr>
          ))}
          <tr style={{ borderTop: "1px solid #8a8f98" }}>
            <td colSpan={2} style={{ padding: "3px 0", fontWeight: 700 }}>
              Order value, before VAT
            </td>
            <td style={{ padding: "3px 0", textAlign: "right", fontWeight: 700 }}>{d.total}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export const orderPaper = (d: OrderFormData): PaperDoc => ({ label: d.order, title: `Order form ${d.order} for ${d.customer}`, body: <OrderForm d={d} /> });
