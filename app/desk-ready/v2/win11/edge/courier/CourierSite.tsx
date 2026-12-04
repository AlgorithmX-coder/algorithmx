"use client";

/* Hopwell Couriers, an invented carrier's business website in Edge: the
 * home page, Book a collection (six numbered parts and a summary), the
 * confirmation, and My bookings with Cancel and Book again. State lives in
 * ctl.edge.courier and s.web; see courierController.ts. */

import "./courier.css";
import { useSim } from "../../ctx";
import { ME } from "../../outlook/mail";
import type { CourierBooking } from "../../web/webState";
import type { EdgeTab } from "../state";
import {
  COLLECT_FROM,
  DELIVER_TO,
  HW_BOOK,
  HW_BOOKINGS,
  HW_HOME,
  SERVICES,
  SIZES,
  collectionDates,
  courierRoute,
  findAddress,
  isoDay,
  money,
  priceFor,
  serviceLabel,
  shortDate,
  sizeLabel,
  ukDate,
  vatIn,
  type BookAddress,
  type FormField,
} from "./courierData";

/** Hopwell's mark: a navy tile with a coral hop over a parcel. Invented. */
export function HopwellMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="#1d2a44" />
      <path d="M7 20c3-9 15-9 18 0" fill="none" stroke="#ff6f59" strokeWidth="3" strokeLinecap="round" />
      <rect x="12" y="17" width="8" height="7" rx="1.2" fill="#fff" />
    </svg>
  );
}

function Wordmark() {
  return (
    <span className="hw-mark">
      <HopwellMark size={30} />
      <span className="hw-mark-t">
        <b>hopwell</b>
        <small>COURIERS</small>
      </span>
    </span>
  );
}

const stop = (x: React.KeyboardEvent) => x.stopPropagation();

function Chrome({ id, here, children }: { id: string; here: "home" | "book" | "bookings" | "booked"; children: React.ReactNode }) {
  const { ctl } = useSim();
  const go = (u: string) => ctl.edge.navigate(id, u);
  return (
    <div className="hw">
      <header className="hw-top">
        <button className="hw-home" data-sim="courier.home" onClick={() => go(HW_HOME)} aria-label="Hopwell Couriers home">
          <Wordmark />
        </button>
        <nav>
          <button data-on={here === "book" || undefined} data-sim="courier.nav.book" onClick={() => go(HW_BOOK)}>
            Book a collection
          </button>
          <button data-on={here === "bookings" || undefined} data-sim="courier.bookings" onClick={() => go(HW_BOOKINGS)}>
            My bookings
          </button>
          <button data-sim="courier.track" onClick={() => ctl.info("courierTrack")}>
            Track a parcel
          </button>
          <button data-sim="courier.help" onClick={() => ctl.info("courierHelp")}>
            Help
          </button>
        </nav>
        <span className="hw-acct">
          <button data-sim="courier.account" onClick={() => ctl.info("courierAccount")}>
            <span className="hw-acct-av">NS</span>
            <span>
              <b>Northfield Supplies</b>
              <small>Business account 40112</small>
            </span>
          </button>
          <button className="hw-signout" data-sim="courier.signout" onClick={() => ctl.info("courierSignOut")}>
            Sign out
          </button>
        </span>
      </header>
      <main className="hw-main">{children}</main>
      <footer className="hw-foot">Hopwell Couriers Ltd. Collections Monday to Friday, 09:00 to 17:00. Prices include VAT.</footer>
    </div>
  );
}

export function CourierSite({ id, tab, url }: { id: string; tab: EdgeTab; url: string }) {
  const r = courierRoute(url);
  void tab;
  if (!r) return null;
  if (r.page === "book") return <BookPage id={id} />;
  if (r.page === "bookings") return <BookingsPage id={id} />;
  if (r.page === "booked") return <BookedPage id={id} refNo={r.ref} />;
  return <HomePage id={id} />;
}

function HomePage({ id }: { id: string }) {
  const { ctl, s } = useSim();
  const live = s.web.bookings.filter((b) => b.status === "booked").length;
  return (
    <Chrome id={id} here="home">
      <section className="hw-hero">
        <h1>Collections from your door, across the UK</h1>
        <p>Book before 15:00 for a collection today. Every parcel tracked, every booking in My bookings.</p>
      </section>
      <div className="hw-cards">
        <button className="hw-card" data-sim="courier.book" onClick={() => ctl.edge.navigate(id, HW_BOOK)}>
          <b>Book a collection</b>
          <span>From your saved addresses, with the price before you book.</span>
          <i>Start booking</i>
        </button>
        <button className="hw-card" data-sim="courier.home.bookings" onClick={() => ctl.edge.navigate(id, HW_BOOKINGS)}>
          <b>My bookings</b>
          <span>
            {live} live {live === 1 ? "booking" : "bookings"}. Cancel one, or book it again on a new date.
          </span>
          <i>See bookings</i>
        </button>
        <button className="hw-card" data-sim="courier.home.track" onClick={() => ctl.info("courierTrack")}>
          <b>Track a parcel</b>
          <span>Where a parcel is now, from its tracking number.</span>
          <i>Track</i>
        </button>
      </div>
    </Chrome>
  );
}

function Part({ n, title, err, children }: { n: number; title: string; err?: string; children: React.ReactNode }) {
  return (
    <section className="hw-part" data-err={err ? true : undefined}>
      <h2>
        <span className="hw-n">{n}</span>
        {title}
      </h2>
      {err && (
        <p className="hw-ferr" role="alert">
          {err}
        </p>
      )}
      {children}
    </section>
  );
}

function AddressPick({ list, value, sim, onPick }: { list: BookAddress[]; value: string | null; sim: string; onPick: (label: string) => void }) {
  return (
    <div className="hw-addrs">
      {list.map((a) => (
        <button key={a.label} className="hw-addr" data-on={value === a.label || undefined} data-sim={`${sim}.${a.label}`} aria-pressed={value === a.label} onClick={() => onPick(a.label)}>
          <span className="hw-radio" />
          <span>
            <b>{a.name}</b>
            <span>
              {a.lines.join(", ")}, {a.town} {a.postcode}
            </span>
            {a.contact && (
              <small>
                {a.contact}
                {a.phone ? `, ${a.phone}` : ""}
              </small>
            )}
          </span>
        </button>
      ))}
    </div>
  );
}

function BookPage({ id }: { id: string }) {
  const { ctl, clock } = useSim();
  const c = ctl.edge.courier.view(id);
  if (!c) return null;
  const f = c.form;
  const set = ctl.edge.courier.setField;
  const err = (k: FormField) => c.errors.find((e) => e.field === k)?.message;
  const dates = collectionDates(clock);
  const n = Number(f.parcels);
  const priced = f.service && f.size && Number.isInteger(n) && n > 0 ? priceFor(f.service, f.size, n) : null;
  const from = f.collect ? findAddress(COLLECT_FROM, f.collect) : undefined;
  const to = f.deliver ? findAddress(DELIVER_TO, f.deliver) : undefined;
  return (
    <Chrome id={id} here="book">
      <div className="hw-bookhead">
        <h1>Book a collection</h1>
        <p>Fill in each part. You see the price before you book.</p>
      </div>
      {c.errors.length > 0 && (
        <div className="hw-errors" role="alert" data-sim="courier.errors">
          <b>Check these before you book</b>
          <ul>
            {c.errors.map((e) => (
              <li key={e.field + e.message}>{e.message}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="hw-book">
        <div className="hw-form">
          <Part n={1} title="Collect from" err={err("collect")}>
            <AddressPick list={COLLECT_FROM} value={f.collect} sim="courier.collect" onPick={(v) => set(id, "collect", v)} />
            <button className="hw-link" data-sim="courier.addAddress" onClick={() => ctl.info("courierAddress")}>
              Add a new address
            </button>
          </Part>
          <Part n={2} title="Deliver to" err={err("deliver")}>
            <AddressPick list={DELIVER_TO} value={f.deliver} sim="courier.deliver" onPick={(v) => set(id, "deliver", v)} />
          </Part>
          <Part n={3} title="Parcels" err={err("parcels") ?? err("weight") ?? err("size")}>
            <div className="hw-row">
              <label className="hw-field">
                <span>Number of parcels</span>
                <input className="hw-input hw-short" data-sim="courier.parcels" inputMode="numeric" value={f.parcels} onChange={(x) => set(id, "parcels", x.target.value)} onKeyDown={stop} />
              </label>
              <label className="hw-field">
                <span>Weight of each parcel</span>
                <span className="hw-unit">
                  <input className="hw-input hw-short" data-sim="courier.weight" inputMode="decimal" value={f.weight} onChange={(x) => set(id, "weight", x.target.value)} onKeyDown={stop} />
                  kg
                </span>
              </label>
            </div>
            <div className="hw-sizes">
              {SIZES.map((z) => (
                <button key={z.k} className="hw-opt" data-on={f.size === z.k || undefined} data-sim={`courier.size.${z.k}`} aria-pressed={f.size === z.k} onClick={() => set(id, "size", z.k)}>
                  <b>{z.label}</b>
                  <span>{z.guide}</span>
                  <small>Up to {z.maxKg} kg</small>
                </button>
              ))}
            </div>
          </Part>
          <Part n={4} title="Service" err={err("service")}>
            <div className="hw-services">
              {SERVICES.map((v) => (
                <button key={v.k} className="hw-opt hw-svc" data-on={f.service === v.k || undefined} data-sim={`courier.service.${v.k}`} aria-pressed={f.service === v.k} onClick={() => set(id, "service", v.k)}>
                  <b>{v.label}</b>
                  <span>{v.detail}</span>
                  <small>{f.size ? `${money(priceFor(v.k, f.size, 1))} a parcel` : "Choose a size for the price"}</small>
                </button>
              ))}
            </div>
          </Part>
          <Part n={5} title="Collection date" err={err("date")}>
            <div className="hw-dates">
              {dates.map((d) => (
                <button key={d} className="hw-date" data-on={f.date === d || undefined} data-sim={`courier.date.${d}`} aria-pressed={f.date === d} onClick={() => set(id, "date", d)}>
                  {shortDate(d)}
                </button>
              ))}
            </div>
            <p className="hw-note">The driver comes between 09:00 and 17:00. To change a date after booking, cancel and book again.</p>
          </Part>
          <Part n={6} title="Your reference" err={err("reference")}>
            <label className="hw-field">
              <span>Printed on the label, so the parcel can be matched when it arrives</span>
              <input className="hw-input" data-sim="courier.reference" maxLength={40} value={f.reference} onChange={(x) => set(id, "reference", x.target.value)} onKeyDown={stop} />
            </label>
          </Part>
        </div>
        <aside className="hw-summary" data-sim="courier.summary">
          <h2>Your booking</h2>
          <dl>
            <dt>From</dt>
            <dd>{from ? `${from.name}, ${from.postcode}` : "Not chosen"}</dd>
            <dt>To</dt>
            <dd>{to ? `${to.name}, ${to.postcode}` : "Not chosen"}</dd>
            <dt>Parcels</dt>
            <dd>{f.weight.trim() ? `${f.parcels || "?"} x ${f.weight.trim()} kg${f.size ? `, ${sizeLabel(f.size).toLowerCase()}` : ""}` : `${f.parcels || "?"} parcel${f.parcels === "1" ? "" : "s"}`}</dd>
            <dt>Service</dt>
            <dd>{f.service ? serviceLabel(f.service) : "Not chosen"}</dd>
            <dt>Collection</dt>
            <dd>{f.date ? shortDate(f.date) : "Not chosen"}</dd>
            <dt>Reference</dt>
            <dd>{f.reference.trim() || "None yet"}</dd>
          </dl>
          <div className="hw-price">
            <span>Total</span>
            <b data-sim="courier.price">{priced !== null ? money(priced) : "--"}</b>
          </div>
          <small className="hw-vat">{priced !== null ? `Includes VAT of ${money(vatIn(priced))}` : "Prices include VAT"}</small>
          <button className="hw-btn" data-sim="courier.submit" onClick={() => ctl.edge.courier.submit(id)}>
            Book collection
          </button>
        </aside>
      </div>
    </Chrome>
  );
}

function BookedPage({ id, refNo }: { id: string; refNo: string | null }) {
  const { ctl, s } = useSim();
  const b = s.web.bookings.find((x) => x.ref === refNo);
  if (!b)
    return (
      <Chrome id={id} here="booked">
        <h1 className="hw-h1">Booking not found</h1>
        <p className="hw-lead">Open My bookings to see every booking on the account.</p>
      </Chrome>
    );
  return (
    <Chrome id={id} here="booked">
      <div className="hw-done" data-sim="courier.booked" data-status={b.status}>
        <div className="hw-done-head">
          <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="11" fill={b.status === "booked" ? "#1d2a44" : "#8a8f99"} />
            <path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div>
            <h1>{b.status === "booked" ? "Collection booked" : "This booking was cancelled"}</h1>
            <p>We have emailed the confirmation to {ME.address}.</p>
          </div>
        </div>
        <div className="hw-refs">
          <div>
            <span>Booking reference</span>
            <b data-sim="courier.ref">{b.ref}</b>
          </div>
          <div>
            <span>Tracking number</span>
            <b data-sim="courier.tracking">{b.tracking}</b>
          </div>
        </div>
        <BookingFacts b={b} />
        <div className="hw-actions">
          <button className="hw-btn" data-sim="courier.labels" onClick={() => ctl.info("courierLabels")}>
            Print labels
          </button>
          <button className="hw-btn hw-btn2" data-sim="courier.booked.bookings" onClick={() => ctl.edge.navigate(id, HW_BOOKINGS)}>
            My bookings
          </button>
          <button className="hw-btn hw-btn2" data-sim="courier.booked.another" onClick={() => ctl.edge.navigate(id, HW_BOOK)}>
            Book another
          </button>
        </div>
      </div>
    </Chrome>
  );
}

function BookingFacts({ b }: { b: CourierBooking }) {
  return (
    <dl className="hw-facts">
      <dt>Collection</dt>
      <dd>{shortDate(b.date)} {b.date.slice(0, 4)}, 09:00 to 17:00</dd>
      <dt>From</dt>
      <dd>
        {b.collect.name}, {b.collect.lines.join(", ")}, {b.collect.town} {b.collect.postcode}
      </dd>
      <dt>To</dt>
      <dd>
        {b.deliver.name}, {b.deliver.lines.join(", ")}, {b.deliver.town} {b.deliver.postcode}
      </dd>
      <dt>Parcels</dt>
      <dd>
        {b.parcels} x {b.weightKg} kg, {sizeLabel(b.size).toLowerCase()}
      </dd>
      <dt>Service</dt>
      <dd>{serviceLabel(b.service)}</dd>
      <dt>Your reference</dt>
      <dd>{b.reference}</dd>
      <dt>Price</dt>
      <dd>
        {money(b.price)} including VAT of {money(vatIn(b.price))}
      </dd>
    </dl>
  );
}

function BookingsPage({ id }: { id: string }) {
  const { ctl, s } = useSim();
  const c = ctl.edge.courier.view(id);
  const list = [...s.web.bookings].sort((a, b) => b.bookedAt - a.bookedAt);
  return (
    <Chrome id={id} here="bookings">
      <div className="hw-bookhead">
        <h1>My bookings</h1>
        <p>
          Every collection booked on Northfield&apos;s account. <b>To change a date, cancel and book again.</b>
        </p>
      </div>
      {list.length === 0 ? (
        <p className="hw-lead">No bookings yet.</p>
      ) : (
        <table className="hw-table" data-sim="courier.list">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Collection</th>
              <th>To</th>
              <th>Parcels</th>
              <th>Service</th>
              <th>Your reference</th>
              <th>Tracking</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((b) => (
              <tr key={b.ref} data-sim={`courier.row.${b.ref}`} data-status={b.status}>
                <td>
                  <b>{b.ref}</b>
                  <small>Booked {ukDate(isoDay(new Date(b.bookedAt)))} by {b.by}</small>
                </td>
                <td>{shortDate(b.date)}</td>
                <td>
                  {b.deliver.name}
                  <small>
                    {b.deliver.town} {b.deliver.postcode}
                  </small>
                </td>
                <td>
                  {b.parcels} x {b.weightKg} kg
                </td>
                <td>{serviceLabel(b.service)}</td>
                <td>{b.reference}</td>
                <td className="hw-mono">{b.status === "booked" ? b.tracking : "Not in use"}</td>
                <td>
                  <span className="hw-status" data-status={b.status}>
                    {b.status === "booked" ? "Booked" : "Cancelled"}
                  </span>
                </td>
                <td className="hw-rowact">
                  {c?.confirm === b.ref ? (
                    <span className="hw-confirm" data-sim="courier.confirm">
                      <span>Cancel {b.ref}? The driver will not come.</span>
                      <button className="hw-btn hw-btn-s hw-danger" data-sim="courier.cancelYes" onClick={() => ctl.edge.courier.cancel(id)}>
                        Yes, cancel it
                      </button>
                      <button className="hw-btn hw-btn-s hw-btn2" data-sim="courier.cancelNo" onClick={() => ctl.edge.courier.askCancel(id, null)}>
                        Keep it
                      </button>
                    </span>
                  ) : (
                    <>
                      {b.status === "booked" && (
                        <button className="hw-btn hw-btn-s hw-btn2" data-sim={`courier.cancel.${b.ref}`} onClick={() => ctl.edge.courier.askCancel(id, b.ref)}>
                          Cancel
                        </button>
                      )}
                      <button className="hw-btn hw-btn-s hw-btn2" data-sim={`courier.again.${b.ref}`} onClick={() => ctl.edge.courier.again(id, b.ref)}>
                        Book again
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Chrome>
  );
}
