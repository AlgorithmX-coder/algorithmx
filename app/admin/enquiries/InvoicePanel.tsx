"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  PAID_WAYS,
  PAY_WITHIN_DAYS,
  checkLines,
  defaultMemo,
  gbp,
  invoiceTotalPence,
  lineTotalPence,
  penceToPounds,
  poundsToPence,
  presetsFor,
  type LinePreset,
  type PaidWay,
} from "@/app/lib/invoiceLines";

export interface InvoiceListItem {
  id: string;
  number: string;
  status: "open" | "paid" | "void";
  totalPence: number;
  units: number;
  sentTo: string;
  hostedUrl: string;
  pdfUrl: string;
  /** Pre-formatted on the server. */
  sent: string;
  due: string;
  /** When it was paid, and how ("Paid by cash"), or "" while unpaid. */
  paid: string;
  paidVia: string;
  /** When Onboard set the company up from it, and which company, or "". */
  onboarded: string;
  orgSlug: string;
  orgName: string;
}

/* One line as staff edit it: the figures as typed, plus how many seats or
   places one of it pays for (0 for a line that is not seats or places). */
interface DraftLine {
  key: number;
  description: string;
  quantity: string;
  price: string;
  unitsEach: number;
}

const STATUS_WORD = { open: "Awaiting payment", paid: "Paid", void: "Cancelled" } as const;
const STATUS_CHIP = { open: "trial", paid: "paid", void: "neutral" } as const;

let nextKey = 1;
function fromPreset(p: LinePreset): DraftLine {
  return { key: nextKey++, description: p.line.description, quantity: String(p.line.quantity), price: penceToPounds(p.line.unitPence), unitsEach: p.unitsEach };
}

/**
 * Invoices on one enquiry, and the form to send one (owner, 2026-12-28).
 *
 * Staff build the lines from ready-made prices (Cyber Secured seats, or
 * the school licence blocks), change anything, then check the invoice and
 * send it. We email it to the enquirer with a button to pay on Stripe. Sending
 * is a two-step press, because it is real money going out to a customer.
 *
 * Paid online, it turns Paid by itself (the Stripe webhook, or the check
 * when this page opens). Paid another way (a bank transfer straight to us,
 * cash, a cheque), staff press Mark paid, say how and when, and confirm:
 * Stripe is told it was paid outside Stripe, which cannot be undone.
 *
 * Once a company invoice is paid, Onboard sets the company up with the
 * seats it paid for and emails its lead (enquiryOnboard.ts). Once only.
 * No VAT is added: AlgorithmX is not VAT registered (owner, 2026-12-29).
 */
export default function InvoicePanel({
  enquiryId,
  kind,
  org,
  email,
  ready,
  today,
  invoices,
}: {
  enquiryId: string;
  kind: "school" | "company";
  org: string;
  email: string;
  /** False where Stripe is not connected (local dev, previews). */
  ready: boolean;
  /** Today in London, "2026-12-30": the latest day money can have arrived. */
  today: string;
  invoices: InvoiceListItem[];
}) {
  const router = useRouter();
  const presets = presetsFor(kind);
  const unitWord = kind === "company" ? "Seats" : "Pupil places";

  const [billTo, setBillTo] = useState(org);
  const [sendTo, setSendTo] = useState(email);
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [postcode, setPostcode] = useState("");
  const [lines, setLines] = useState<DraftLine[]>(() => [fromPreset(presets[0])]);
  const [unitsTyped, setUnitsTyped] = useState<string | null>(null);
  const [days, setDays] = useState<number>(30);
  const [po, setPo] = useState("");
  const [memo, setMemo] = useState("");
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [paying, setPaying] = useState<string | null>(null);
  const [payWay, setPayWay] = useState<PaidWay>("bank transfer");
  const [payOn, setPayOn] = useState(today);
  const [rowDone, setRowDone] = useState<string | null>(null);
  const [onboarding, setOnboarding] = useState<string | null>(null);
  const [firmName, setFirmName] = useState(org);
  const [leadEmail, setLeadEmail] = useState(email);

  const parsed = useMemo(
    () => lines.map((l) => ({ description: l.description, quantity: Number(l.quantity), unitPence: poundsToPence(l.price) ?? NaN })),
    [lines],
  );
  const suggestedUnits = lines.reduce((s, l) => s + (Number(l.quantity) || 0) * l.unitsEach, 0);
  const units = unitsTyped === null ? suggestedUnits : Number(unitsTyped);
  const linesOk = checkLines(parsed) === null;
  const total = linesOk ? invoiceTotalPence(parsed) : null;
  const memoShown = memo.trim() || defaultMemo(kind, billTo.trim() || org, units || 0);

  function edit(key: number, patch: Partial<DraftLine>) {
    setChecking(false);
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function problem(): string | null {
    if (!billTo.trim()) return "Fill in who the invoice is to.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sendTo.trim())) return "Check the email address the invoice goes to.";
    const bad = checkLines(parsed);
    if (bad) return bad;
    if (!Number.isInteger(units) || units < 1) return `Say how many ${unitWord.toLowerCase()} this invoice pays for.`;
    return null;
  }

  function check() {
    setDone(null);
    const p = problem();
    setErr(p);
    if (!p) setChecking(true);
  }

  async function post(body: object): Promise<{ invoice?: { paidVia?: string }; created?: boolean; name?: string; seats?: number; total?: number; emailed?: boolean } | null> {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/enquiries/invoices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = (await res.json().catch(() => ({}))) as { error?: string; invoice?: { paidVia?: string }; created?: boolean; name?: string; seats?: number; total?: number; emailed?: boolean };
      if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
      router.refresh();
      return j;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  function fields() {
    return {
      id: enquiryId,
      billTo: billTo.trim(),
      email: sendTo.trim(),
      address: { line1, city, postcode },
      lines: parsed,
      units,
      payWithinDays: days,
      poNumber: po.trim() || undefined,
      memo: memo.trim() || undefined,
    };
  }

  async function send() {
    const ok = await post({ action: "send", ...fields() });
    if (ok) {
      setChecking(false);
      setDone(`Sent. The invoice is on its way to ${sendTo.trim()}, with the PDF attached.`);
    }
  }

  /* The PDF exactly as it will go, marked Preview. The tab is opened
     before the wait, so a pop-up blocker lets it through. */
  async function preview() {
    const p = problem();
    setErr(p);
    if (p) return;
    const tab = window.open("", "_blank");
    setPreviewing(true);
    try {
      const res = await fetch("/api/admin/enquiries/invoices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "preview", ...fields() }) });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? "The preview did not open.");
      }
      const url = URL.createObjectURL(await res.blob());
      if (tab) tab.location.href = url;
      else window.location.assign(url);
    } catch (e) {
      tab?.close();
      setErr(e instanceof Error ? e.message : "The preview did not open.");
    } finally {
      setPreviewing(false);
    }
  }

  async function cancel(id: string) {
    if (await post({ action: "cancel", invoiceId: id })) setCancelling(null);
  }

  function startOnboarding(id: string) {
    setErr(null);
    setRowDone(null);
    setPaying(null);
    setCancelling(null);
    setFirmName(org);
    setLeadEmail(email);
    setOnboarding(id);
  }

  async function onboard(i: InvoiceListItem) {
    const j = await post({ action: "onboard", invoiceId: i.id, firmName: firmName.trim(), adminEmail: leadEmail.trim() });
    if (!j) return;
    setOnboarding(null);
    const seats = `${j.seats} ${j.seats === 1 ? "seat" : "seats"}`;
    setRowDone(
      (j.created ? `${j.name} is set up with ${seats}.` : `${seats} added to ${j.name}, ${j.total} in all.`) +
        (j.emailed ? ` ${leadEmail.trim()} has been emailed.` : " The email did not send; open the company page to copy their link."),
    );
  }

  function startPaying(id: string) {
    setErr(null);
    setRowDone(null);
    setCancelling(null);
    setOnboarding(null);
    setPayWay("bank transfer");
    setPayOn(today);
    setPaying(id);
  }

  async function markPaid(i: InvoiceListItem) {
    const j = await post({ action: "paid", invoiceId: i.id, way: payWay, receivedOn: payOn });
    if (!j) return;
    setPaying(null);
    setRowDone(
      j.invoice?.paidVia === "stripe"
        ? `Stripe says ${i.number || "it"} was already paid online, so it is marked paid through Stripe.`
        : `${i.number || "The invoice"} is marked paid by ${payWay}. Stripe now shows it as paid outside Stripe.`,
    );
  }

  return (
    <section className="ad-card ad-invoices">
      <div className="ad-panel-head">
        <div>
          <h2 className="ad-h2">Invoices</h2>
          <p className="ad-note">We email the invoice as a PDF, with a button to pay it through Stripe by card or bank transfer. Paid that way, it turns Paid by itself. If they pay another way, press Mark paid. No VAT is added, because AlgorithmX is not VAT registered.</p>
        </div>
      </div>

      {invoices.length > 0 && (
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr><th>Invoice</th><th>Sent</th><th>For</th><th className="num">Total</th><th>Status</th><th aria-label="Actions" /></tr>
            </thead>
            <tbody>
              {invoices.map((i) => (
                <tr key={i.id}>
                  <td><b>{i.number || "No number"}</b><small>{i.sentTo}</small></td>
                  <td>{i.sent}{i.status === "open" && i.due && <small>Due {i.due}</small>}</td>
                  <td>{i.units} {kind === "company" ? (i.units === 1 ? "seat" : "seats") : "places"}</td>
                  <td className="num"><b>{gbp(i.totalPence)}</b></td>
                  <td>
                    <span className={`ad-chip ${STATUS_CHIP[i.status]}`}>{STATUS_WORD[i.status]}</span>
                    {i.status === "paid" && (i.paidVia || i.paid) && <small>{[i.paidVia, i.paid].filter(Boolean).join(", ")}</small>}
                    {i.onboarded && <small>Set up {i.onboarded}{i.orgName ? `, ${i.orgName}` : ""}</small>}
                  </td>
                  <td>
                    {onboarding === i.id ? (
                      <div className="ad-inv-confirm paid">
                        <span>Set up the company for {i.number || "this invoice"}?</span>
                        <div className="ad-inv-paid-fields">
                          <label>
                            Company name
                            <input value={firmName} maxLength={120} onChange={(e) => setFirmName(e.target.value)} />
                          </label>
                          <label>
                            Who runs it
                            <input type="email" value={leadEmail} onChange={(e) => setLeadEmail(e.target.value)} />
                          </label>
                        </div>
                        <span>It gets {i.units} Cyber Secured {i.units === 1 ? "seat" : "seats"} and is ticked paid. The person who runs it is emailed their sign-in link and the team link for their staff. If they already run a company here, the seats are added to it instead.</span>
                        {err && <span className="ad-err">{err}</span>}
                        <div className="ad-enq-actions">
                          <button type="button" className="ad-btn ad-btn-pri" disabled={busy || !firmName.trim() || !leadEmail.trim()} onClick={() => onboard(i)}>{busy ? "Setting up…" : "Yes, set them up"}</button>
                          <button type="button" className="ad-btn" disabled={busy} onClick={() => setOnboarding(null)}>Go back</button>
                        </div>
                      </div>
                    ) : paying === i.id ? (
                      <div className="ad-inv-confirm paid">
                        <span>Mark {i.number || "this invoice"} for {gbp(i.totalPence)} paid?</span>
                        <div className="ad-inv-paid-fields">
                          <label>
                            How they paid
                            <select value={payWay} onChange={(e) => setPayWay(e.target.value as PaidWay)}>
                              {PAID_WAYS.map((w) => <option key={w} value={w}>{w.charAt(0).toUpperCase() + w.slice(1)}</option>)}
                            </select>
                          </label>
                          <label>
                            Money arrived on
                            <input type="date" value={payOn} max={today} onChange={(e) => setPayOn(e.target.value)} />
                          </label>
                        </div>
                        <span>Only once the money is in the bank. Stripe is told it was paid outside Stripe, so the pay page stops taking money. This cannot be undone.</span>
                        {err && <span className="ad-err">{err}</span>}
                        <div className="ad-enq-actions">
                          <button type="button" className="ad-btn ad-btn-pri" disabled={busy || !payOn} onClick={() => markPaid(i)}>{busy ? "Marking…" : "Yes, mark it paid"}</button>
                          <button type="button" className="ad-btn" disabled={busy} onClick={() => setPaying(null)}>Go back</button>
                        </div>
                      </div>
                    ) : cancelling === i.id ? (
                      <div className="ad-inv-confirm">
                        <span>Cancel {i.number || "this invoice"}? They will not be able to pay it.</span>
                        <div className="ad-enq-actions">
                          <button type="button" className="ad-btn ad-btn-danger" disabled={busy} onClick={() => cancel(i.id)}>{busy ? "Cancelling…" : "Yes, cancel it"}</button>
                          <button type="button" className="ad-btn" disabled={busy} onClick={() => setCancelling(null)}>Keep it</button>
                        </div>
                      </div>
                    ) : (
                      <div className="ad-enq-actions">
                        <a className="ad-btn" href={`/api/admin/enquiries/invoices/pdf?id=${encodeURIComponent(i.id)}`} target="_blank" rel="noreferrer">PDF</a>
                        {i.hostedUrl && i.status === "open" && <a className="ad-btn" href={i.hostedUrl} target="_blank" rel="noreferrer">Pay page</a>}
                        {kind === "company" && i.status === "paid" && !i.onboarded && <button type="button" className="ad-btn ad-btn-pri" onClick={() => startOnboarding(i.id)}>Onboard</button>}
                        {i.orgSlug && <a className="ad-btn" href={`/ai-cleared/ops/${encodeURIComponent(i.orgSlug)}`}>Company page</a>}
                        {i.status === "open" && ready && <button type="button" className="ad-btn" onClick={() => startPaying(i.id)}>Mark paid</button>}
                        {i.status === "open" && ready && <button type="button" className="ad-btn ad-btn-danger" onClick={() => { setErr(null); setPaying(null); setCancelling(i.id); }}>Cancel</button>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rowDone && <p className="ad-ok" role="status">{rowDone}</p>}
        </div>
      )}

      <div className="ad-form ad-inv-form">
        <h3 className="ad-h2">{invoices.length ? "Send another invoice" : "Send an invoice"}</h3>
        {!ready && <div className="ad-made warn">Stripe is not connected on this copy of the site, so the invoice cannot be sent from here. On the live site it can.</div>}

        <div className="ad-row">
          <label>Bill to <input value={billTo} maxLength={120} onChange={(e) => { setBillTo(e.target.value); setChecking(false); }} /></label>
          <label>Send to <input type="email" value={sendTo} onChange={(e) => { setSendTo(e.target.value); setChecking(false); }} /></label>
        </div>
        <div className="ad-row three">
          <label>Address <input value={line1} placeholder="Optional" onChange={(e) => { setLine1(e.target.value); setChecking(false); }} /></label>
          <label>Town <input value={city} placeholder="Optional" onChange={(e) => { setCity(e.target.value); setChecking(false); }} /></label>
          <label>Postcode <input value={postcode} placeholder="Optional" onChange={(e) => { setPostcode(e.target.value); setChecking(false); }} /></label>
        </div>

        <div className="ad-inv-lines" role="group" aria-label="Invoice lines">
          <div className="ad-inv-line ad-inv-line-head" aria-hidden>
            <span>Description</span><span>Qty</span><span>Price each (£)</span><span className="num">Amount</span><span />
          </div>
          {lines.map((l, idx) => {
            const p = parsed[idx];
            const amount = Number.isInteger(p.quantity) && p.quantity > 0 && Number.isFinite(p.unitPence) ? gbp(lineTotalPence(p)) : "";
            return (
              <div className="ad-inv-line" key={l.key}>
                <input aria-label={`Line ${idx + 1} description`} value={l.description} placeholder="Description" maxLength={200} onChange={(e) => edit(l.key, { description: e.target.value })} />
                <input aria-label={`Line ${idx + 1} quantity`} inputMode="numeric" placeholder="Qty" value={l.quantity} onChange={(e) => edit(l.key, { quantity: e.target.value.replace(/[^\d]/g, "") })} />
                <input aria-label={`Line ${idx + 1} price each in pounds`} inputMode="decimal" placeholder="£ each" value={l.price} onChange={(e) => edit(l.key, { price: e.target.value })} />
                <span className="num ad-inv-amount">{amount}</span>
                <button type="button" className="ad-inv-remove" aria-label={`Remove line ${idx + 1}`} disabled={lines.length === 1} onClick={() => { setChecking(false); setLines((ls) => ls.filter((x) => x.key !== l.key)); }}>×</button>
              </div>
            );
          })}
          <div className="ad-enq-actions ad-inv-add">
            {presets.map((p) => (
              <button key={p.key} type="button" className="ad-btn" onClick={() => { setChecking(false); setLines((ls) => [...ls, fromPreset(p)]); }}>Add: {p.label}</button>
            ))}
            <button type="button" className="ad-btn" onClick={() => { setChecking(false); setLines((ls) => [...ls, { key: nextKey++, description: "", quantity: "1", price: "", unitsEach: 0 }]); }}>Add a blank line</button>
          </div>
        </div>

        <div className="ad-row three">
          <label>
            {unitWord} it pays for
            <input inputMode="numeric" value={unitsTyped ?? String(suggestedUnits)} onChange={(e) => { setUnitsTyped(e.target.value.replace(/[^\d]/g, "")); setChecking(false); }} />
          </label>
          <label>
            Pay within
            <select value={days} onChange={(e) => { setDays(Number(e.target.value)); setChecking(false); }}>
              {PAY_WITHIN_DAYS.map((d) => <option key={d} value={d}>{d} days</option>)}
            </select>
          </label>
          <label>PO number <input value={po} maxLength={60} placeholder="If they gave one" onChange={(e) => { setPo(e.target.value); setChecking(false); }} /></label>
        </div>
        <label>
          Note on the invoice
          <textarea className="ad-inv-memo" rows={2} maxLength={500} value={memo} placeholder={memoShown} onChange={(e) => { setMemo(e.target.value); setChecking(false); }} />
        </label>

        <div className="ad-inv-total">
          <span>Total to pay</span>
          <b>{total === null ? "Check the lines" : gbp(total)}</b>
          <small>No VAT</small>
        </div>

        {checking && total !== null ? (
          <div className="ad-made">
            <b>Send this invoice for {gbp(total)} to {sendTo.trim()}?</b>
            <span>It is emailed to them straight away, with the PDF attached and a button to pay through Stripe. It pays for {units} {unitWord.toLowerCase()}, due within {days} days.</span>
            <span>
              <button type="button" className="ad-btn ad-btn-pri" disabled={busy || !ready} onClick={send}>{busy ? "Sending…" : "Send invoice"}</button>
              <button type="button" className="ad-btn" disabled={busy || previewing} onClick={preview}>{previewing ? "Opening…" : "Preview PDF"}</button>
              <button type="button" className="ad-btn" disabled={busy} onClick={() => setChecking(false)}>Go back</button>
            </span>
          </div>
        ) : (
          <div className="ad-reply-actions">
            <button type="button" className="ad-btn ad-btn-pri" onClick={check}>Check invoice</button>
            <button type="button" className="ad-btn" disabled={previewing} onClick={preview}>{previewing ? "Opening…" : "Preview PDF"}</button>
            {done && <span className="ad-ok" role="status">{done}</span>}
          </div>
        )}
        {err && !paying && !onboarding && <div className="ad-err">{err}</div>}
      </div>
    </section>
  );
}
