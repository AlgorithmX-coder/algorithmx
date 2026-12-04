"use client";

import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import { Ic } from "./Icon";
import "./finance.css";

/* The firm's finance system: a plain, believable accounts-payable web app,
 * the kind a mid-sized firm runs in the browser. It imitates no real
 * product and carries no vendor logo. Its invented name is "Ledgerwell"
 * (change it with appName). Suppliers with bank details and the history of
 * every change, purchase orders, invoices, and this week's payment run.
 * All data comes from props. */

export type FinChange = {
  when: string;
  field: string;
  from?: string;
  to?: string;
  by: string;
  approvedBy?: string;
  note?: string;
};

export type FinSupplier = {
  id: string;
  code: string;
  name: string;
  status: "Active" | "On hold" | "Inactive";
  contact?: string;
  email?: string;
  phone?: string;
  address?: string[];
  bank?: { accountName: string; sortCode: string; accountNumber: string; note?: string };
  bankChanged?: string;
  changes?: FinChange[];
  payments?: { date: string; ref: string; amount: string }[];
  paymentCount?: number;
};

export type FinOrderLine = { desc: string; qty?: string; unit?: string; total?: string };

export type FinOrder = {
  id: string;
  supplierId: string;
  raisedBy: string;
  date: string;
  status: "Draft" | "Approved" | "Received" | "Invoiced" | "Closed";
  description: string;
  lines: FinOrderLine[];
  net?: string;
  vat?: string;
  total: string;
  received?: string;
};

export type FinInvoice = {
  id: string;
  supplierId: string;
  orderId?: string;
  received: string;
  due?: string;
  amount: string;
  status: "Awaiting approval" | "Approved" | "On hold" | "Paid" | "Queried";
};

export type FinRunItem = {
  id: string;
  supplierId?: string;
  payee: string;
  ref: string;
  account: string;
  amount: string;
  status: "Pending approval" | "Approved" | "Held" | "Removed";
};

export type FinRun = { id: string; date: string; status: string; items: FinRunItem[] };

export type FinView =
  | { page: "suppliers"; query?: string }
  | { page: "supplier"; id: string }
  | { page: "orders" }
  | { page: "order"; id: string }
  | { page: "invoices" }
  | { page: "run" };

export type FinanceAppProps = {
  appName?: string;
  entity: string;
  user: { name: string; initials: string };
  suppliers: FinSupplier[];
  orders: FinOrder[];
  invoices: FinInvoice[];
  run?: FinRun;
  /** Controlled view. Leave out to let the app keep its own. */
  view?: FinView;
  onView?: (v: FinView) => void;
  onRunAction?: (ids: string[], action: "approve" | "hold" | "remove") => void;
};

const NAV: { page: FinView["page"]; label: string; icon: string }[] = [
  { page: "suppliers", label: "Suppliers", icon: "building_20_regular" },
  { page: "orders", label: "Purchase orders", icon: "document_bullet_list_20_regular" },
  { page: "invoices", label: "Invoices", icon: "receipt_20_regular" },
  { page: "run", label: "Payment runs", icon: "payment_20_regular" },
];

function tone(s: string) {
  if (/^(Active|Approved|Paid|Received|Closed)$/.test(s)) return "ok";
  if (/hold|Held|Queried|Removed/i.test(s)) return "warn";
  if (/Awaiting|Pending|Invoiced|Draft/.test(s)) return "wait";
  return "";
}

function Badge({ s }: { s: string }) {
  return <span className={`fin-badge ${tone(s)}`}>{s}</span>;
}

export default function FinanceApp({ appName = "Ledgerwell", entity, user, suppliers, orders, invoices, run, view: viewProp, onView, onRunAction }: FinanceAppProps) {
  const [own, setOwn] = useState<FinView>({ page: "suppliers" });
  const view = viewProp ?? own;
  const go = (v: FinView) => { if (!viewProp) setOwn(v); onView?.(v); };
  const [query, setQuery] = useState(view.page === "suppliers" ? view.query ?? "" : "");
  const [picked, setPicked] = useState<string[]>([]);
  const viewQuery = view.page === "suppliers" ? view.query : undefined;
  useEffect(() => { if (viewQuery !== undefined) setQuery(viewQuery); }, [viewQuery]);
  const sup = (id?: string) => suppliers.find((s) => s.id === id);

  const navOn = view.page === "supplier" ? "suppliers" : view.page === "order" ? "orders" : view.page;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter((s) => [s.name, s.code, s.email ?? "", s.contact ?? ""].join(" ").toLowerCase().includes(q));
  }, [query, suppliers]);

  const crumbs = (items: { label: string; to?: FinView }[]) => (
    <div className="fin-crumbs">
      {items.map((c, i) => (
        <span key={i}>
          {i > 0 && <Ic n="chevron_right_16_regular" s={12} />}
          {c.to ? <button type="button" onClick={() => go(c.to!)}>{c.label}</button> : <b>{c.label}</b>}
        </span>
      ))}
    </div>
  );

  let body: ReactNode = null;

  if (view.page === "suppliers") {
    body = (
      <>
        <div className="fin-head">
          <h1>Suppliers</h1>
          <span className="fin-sp" />
          <button type="button" className="fin-btn"><Ic n="arrow_export_20_regular" s={16} />Export</button>
          <button type="button" className="fin-btn pri"><Ic n="add_20_regular" s={16} />New supplier</button>
        </div>
        <div className="fin-toolbar">
          <label className="fin-search">
            <Ic n="search_20_regular" s={16} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, code or email" aria-label="Search suppliers" />
            {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><Ic n="dismiss_20_regular" s={14} /></button>}
          </label>
          <span className="fin-filter"><Ic n="filter_20_regular" s={16} />Status: All</span>
          <span className="fin-count">{filtered.length} {filtered.length === 1 ? "supplier" : "suppliers"}</span>
        </div>
        <div className="fin-card fin-tablecard">
          <table className="fin-table">
            <thead><tr><th>Code</th><th>Supplier</th><th>Remittance email</th><th>Phone</th><th>Bank details changed</th><th>Status</th></tr></thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className="click" onClick={() => go({ page: "supplier", id: s.id })}>
                  <td className="mono">{s.code}</td>
                  <td><button type="button" className="fin-a" onClick={(e) => { e.stopPropagation(); go({ page: "supplier", id: s.id }); }}>{s.name}</button></td>
                  <td>{s.email}</td>
                  <td className="nowrap">{s.phone}</td>
                  <td>{s.bankChanged ?? ""}</td>
                  <td><Badge s={s.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="fin-empty">
              <Ic n="search_20_regular" s={28} />
              <b>No suppliers match &ldquo;{query.trim()}&rdquo;</b>
              <span>Check the spelling, or search by supplier code.</span>
            </div>
          )}
        </div>
      </>
    );
  }

  if (view.page === "supplier") {
    const s = sup(view.id);
    if (s) {
      const sOrders = orders.filter((o) => o.supplierId === s.id);
      body = (
        <>
          {crumbs([{ label: "Suppliers", to: { page: "suppliers" } }, { label: s.name }])}
          <div className="fin-head">
            <h1>{s.name}</h1>
            <Badge s={s.status} />
            <span className="fin-code mono">{s.code}</span>
            <span className="fin-sp" />
            <button type="button" className="fin-btn"><Ic n="edit_20_regular" s={16} />Edit</button>
            <button type="button" className="fin-btn"><Ic n="more_horizontal_20_regular" s={16} /></button>
          </div>
          <div className="fin-grid">
            <section className="fin-card">
              <h2>Supplier details</h2>
              <dl className="fin-dl">
                {s.contact && (<><dt>Contact</dt><dd>{s.contact}</dd></>)}
                {s.phone && (<><dt>Phone</dt><dd>{s.phone}</dd></>)}
                {s.email && (<><dt>Remittance email</dt><dd>{s.email}</dd></>)}
                {s.address && (<><dt>Address</dt><dd>{s.address.map((l) => <div key={l}>{l}</div>)}</dd></>)}
                {s.paymentCount !== undefined && (<><dt>Payments made</dt><dd>{s.paymentCount}</dd></>)}
              </dl>
            </section>
            <section className="fin-card">
              <h2>Bank details <Ic n="lock_closed_20_regular" s={14} /></h2>
              {s.bank ? (
                <dl className="fin-dl">
                  <dt>Account name</dt><dd>{s.bank.accountName}</dd>
                  <dt>Sort code</dt><dd className="mono">{s.bank.sortCode}</dd>
                  <dt>Account number</dt><dd className="mono">{s.bank.accountNumber}</dd>
                  {s.bankChanged && (<><dt>Last changed</dt><dd>{s.bankChanged}</dd></>)}
                </dl>
              ) : <p className="fin-muted">No bank details on file.</p>}
              {s.bank?.note && <p className="fin-note">{s.bank.note}</p>}
            </section>
          </div>
          <section className="fin-card">
            <h2>Change history</h2>
            {s.changes && s.changes.length > 0 ? (
              <table className="fin-table">
                <thead><tr><th>Date</th><th>Field</th><th>Changed from</th><th>Changed to</th><th>Changed by</th><th>Approved by</th></tr></thead>
                <tbody>
                  {s.changes.map((c, i) => (
                    <Fragment key={i}>
                      <tr className={c.note ? "has-note" : ""}>
                        <td className="nowrap">{c.when}</td>
                        <td>{c.field}</td>
                        <td className="mono">{c.from ?? ""}</td>
                        <td className="mono">{c.to ?? ""}</td>
                        <td>{c.by}</td>
                        <td>{c.approvedBy ?? ""}</td>
                      </tr>
                      {c.note && (
                        <tr className="fin-noterow"><td /><td colSpan={5}><Ic n="note_20_regular" s={14} />{c.note}</td></tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            ) : <p className="fin-muted">No changes recorded.</p>}
          </section>
          {(sOrders.length > 0 || (s.payments && s.payments.length > 0)) && (
            <div className="fin-grid">
              {sOrders.length > 0 && (
                <section className="fin-card">
                  <h2>Purchase orders</h2>
                  <table className="fin-table">
                    <thead><tr><th>Order</th><th>Date</th><th className="num">Total</th><th>Status</th></tr></thead>
                    <tbody>{sOrders.map((o) => (
                      <tr key={o.id} className="click" onClick={() => go({ page: "order", id: o.id })}>
                        <td><button type="button" className="fin-a mono" onClick={(e) => { e.stopPropagation(); go({ page: "order", id: o.id }); }}>{o.id}</button></td>
                        <td className="nowrap">{o.date}</td><td className="num">{o.total}</td><td><Badge s={o.status} /></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </section>
              )}
              {s.payments && s.payments.length > 0 && (
                <section className="fin-card">
                  <h2>Recent payments</h2>
                  <table className="fin-table">
                    <thead><tr><th>Date</th><th>Reference</th><th className="num">Amount</th></tr></thead>
                    <tbody>{s.payments.map((p, i) => <tr key={i}><td className="nowrap">{p.date}</td><td className="mono">{p.ref}</td><td className="num">{p.amount}</td></tr>)}</tbody>
                  </table>
                </section>
              )}
            </div>
          )}
        </>
      );
    }
  }

  if (view.page === "orders") {
    body = (
      <>
        <div className="fin-head">
          <h1>Purchase orders</h1>
          <span className="fin-sp" />
          <button type="button" className="fin-btn pri"><Ic n="add_20_regular" s={16} />New order</button>
        </div>
        <div className="fin-card fin-tablecard">
          <table className="fin-table">
            <thead><tr><th>Order</th><th>Supplier</th><th>Description</th><th>Raised by</th><th>Date</th><th className="num">Total</th><th>Status</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="click" onClick={() => go({ page: "order", id: o.id })}>
                  <td><button type="button" className="fin-a mono" onClick={(e) => { e.stopPropagation(); go({ page: "order", id: o.id }); }}>{o.id}</button></td>
                  <td>{sup(o.supplierId)?.name}</td>
                  <td className="clip">{o.description}</td>
                  <td>{o.raisedBy}</td>
                  <td className="nowrap">{o.date}</td>
                  <td className="num">{o.total}</td>
                  <td><Badge s={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  if (view.page === "order") {
    const o = orders.find((x) => x.id === view.id);
    if (o) {
      const s = sup(o.supplierId);
      body = (
        <>
          {crumbs([{ label: "Purchase orders", to: { page: "orders" } }, { label: o.id }])}
          <div className="fin-head">
            <h1 className="mono">{o.id}</h1>
            <Badge s={o.status} />
            <span className="fin-sp" />
            <button type="button" className="fin-btn"><Ic n="print_20_regular" s={16} />Print</button>
          </div>
          <div className="fin-grid">
            <section className="fin-card">
              <h2>Order</h2>
              <dl className="fin-dl">
                <dt>Supplier</dt><dd>{s ? <button type="button" className="fin-a" onClick={() => go({ page: "supplier", id: s.id })}>{s.name}</button> : ""}</dd>
                <dt>Description</dt><dd>{o.description}</dd>
                <dt>Raised by</dt><dd>{o.raisedBy}</dd>
                <dt>Date raised</dt><dd>{o.date}</dd>
              </dl>
            </section>
            <section className="fin-card">
              <h2>Goods received</h2>
              {o.received ? <p className="fin-p"><Ic n="checkmark_circle_20_filled" s={16} className="fin-okic" />{o.received}</p> : <p className="fin-muted">Not yet received.</p>}
            </section>
          </div>
          <section className="fin-card">
            <h2>Lines</h2>
            <table className="fin-table">
              <thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Unit price</th><th className="num">Line total</th></tr></thead>
              <tbody>{o.lines.map((l, i) => <tr key={i}><td>{l.desc}</td><td className="num">{l.qty ?? ""}</td><td className="num">{l.unit ?? ""}</td><td className="num">{l.total ?? ""}</td></tr>)}</tbody>
              <tfoot>
                {o.net && <tr><td colSpan={3} className="num">Net</td><td className="num">{o.net}</td></tr>}
                {o.vat && <tr><td colSpan={3} className="num">VAT</td><td className="num">{o.vat}</td></tr>}
                <tr className="tot"><td colSpan={3} className="num">Total</td><td className="num">{o.total}</td></tr>
              </tfoot>
            </table>
          </section>
        </>
      );
    }
  }

  if (view.page === "invoices") {
    body = (
      <>
        <div className="fin-head">
          <h1>Invoices</h1>
          <span className="fin-sp" />
          <button type="button" className="fin-btn"><Ic n="arrow_export_20_regular" s={16} />Export</button>
        </div>
        <div className="fin-card fin-tablecard">
          <table className="fin-table">
            <thead><tr><th>Invoice</th><th>Supplier</th><th>Order</th><th>Received</th><th>Due</th><th className="num">Amount</th><th>Status</th></tr></thead>
            <tbody>
              {invoices.map((v) => (
                <tr key={v.id}>
                  <td className="mono">{v.id}</td>
                  <td>{sup(v.supplierId) ? <button type="button" className="fin-a" onClick={() => go({ page: "supplier", id: v.supplierId })}>{sup(v.supplierId)?.name}</button> : ""}</td>
                  <td>{v.orderId ? <button type="button" className="fin-a mono" onClick={() => go({ page: "order", id: v.orderId! })}>{v.orderId}</button> : <span className="fin-muted">No order</span>}</td>
                  <td className="nowrap">{v.received}</td>
                  <td className="nowrap">{v.due ?? ""}</td>
                  <td className="num">{v.amount}</td>
                  <td><Badge s={v.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  if (view.page === "run" && run) {
    const live = run.items.filter((i) => i.status !== "Removed");
    const allOn = picked.length > 0 && picked.length === live.length;
    const act = (a: "approve" | "hold" | "remove") => { if (picked.length) { onRunAction?.(picked, a); setPicked([]); } };
    body = (
      <>
        {crumbs([{ label: "Payment runs" }, { label: run.id }])}
        <div className="fin-head">
          <h1>Payment run {run.id}</h1>
          <Badge s={run.status} />
          <span className="fin-sp" />
          <span className="fin-muted fin-when">Payment date {run.date}</span>
        </div>
        <div className="fin-toolbar">
          <button type="button" className="fin-btn pri" disabled={!picked.length} onClick={() => act("approve")}><Ic n="checkmark_20_regular" s={16} />Approve</button>
          <button type="button" className="fin-btn" disabled={!picked.length} onClick={() => act("hold")}><Ic n="pause_20_regular" s={16} />Hold</button>
          <button type="button" className="fin-btn" disabled={!picked.length} onClick={() => act("remove")}><Ic n="dismiss_20_regular" s={16} />Remove from run</button>
          <span className="fin-count">{picked.length ? `${picked.length} selected` : ""}</span>
        </div>
        <div className="fin-card fin-tablecard">
          <table className="fin-table">
            <thead>
              <tr>
                <th className="cb"><input type="checkbox" aria-label="Select all" checked={allOn} onChange={(e) => setPicked(e.target.checked ? live.map((i) => i.id) : [])} /></th>
                <th>Payee</th><th className="wide">Reference</th><th>Pay to</th><th className="num">Amount</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {run.items.map((i) => (
                <tr key={i.id} className={i.status === "Removed" ? "gone" : picked.includes(i.id) ? "on" : ""}>
                  <td className="cb"><input type="checkbox" aria-label={`Select ${i.payee}`} disabled={i.status === "Removed"} checked={picked.includes(i.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, i.id] : p.filter((x) => x !== i.id)))} /></td>
                  <td>{i.supplierId ? <button type="button" className="fin-a" onClick={() => go({ page: "supplier", id: i.supplierId! })}>{i.payee}</button> : i.payee}<span className="fin-sub mono">{i.ref}</span></td>
                  <td className="mono wide">{i.ref}</td>
                  <td className="mono nowrap">{i.account}</td>
                  <td className="num">{i.amount}</td>
                  <td><Badge s={i.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="fin-tfoot">
            <span>{live.length} payments</span>
            <span className="fin-sp" />
            <span>Awaiting approval: {run.items.filter((i) => i.status === "Pending approval").length}</span>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="fin">
      <header className="fin-top">
        <span className="fin-waffle"><Ic n="navigation_20_regular" s={18} /></span>
        <span className="fin-brand">{appName}</span>
        <span className="fin-entity">{entity}<Ic n="chevron_down_16_regular" s={12} /></span>
        <label className="fin-gsearch">
          <Ic n="search_20_regular" s={16} />
          <input placeholder="Search suppliers, orders and invoices" aria-label="Search" onKeyDown={(e) => {
            if (e.key === "Enter") { const v = (e.target as HTMLInputElement).value; setQuery(v); go({ page: "suppliers", query: v }); }
          }} />
        </label>
        <span className="fin-sp" />
        <span className="fin-tic"><Ic n="question_circle_20_regular" s={18} /></span>
        <span className="fin-tic"><Ic n="alert_20_regular" s={18} /></span>
        <span className="fin-me" title={user.name}>{user.initials}</span>
      </header>
      <div className="fin-body">
        <nav className="fin-nav" aria-label={appName}>
          {NAV.map((n) => (
            <button key={n.page} type="button" title={n.label} className={navOn === n.page ? "on" : ""} onClick={() => { if (n.page === "suppliers") setQuery(""); go(n.page === "suppliers" ? { page: "suppliers" } : ({ page: n.page } as FinView)); }}>
              <Ic n={n.icon} s={18} />
              <span>{n.label}</span>
            </button>
          ))}
          <span className="fin-navsep" />
          <button type="button" title="Reports"><Ic n="data_bar_vertical_20_regular" s={18} /><span>Reports</span></button>
          <button type="button" title="Settings"><Ic n="settings_20_regular" s={18} /><span>Settings</span></button>
        </nav>
        <main className="fin-main">{body}</main>
      </div>
    </div>
  );
}
