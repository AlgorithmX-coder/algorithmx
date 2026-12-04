"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BrowserFrame, Coach, Workstation, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { PDF_TAB_ICON } from "@/app/corporate-v2/cleared-m2/Documents";
import {
  EdgeExtras,
  ExtensionPopup,
  FakeUpdatePage,
  FinanceApp,
  MicrosoftSignIn,
  OneDriveFiles,
  PdfViewer,
  ShareDialog,
  type EdgeDownload,
  type EdgeFlyout,
  type FinRun,
  type FinView,
  type SignInStep,
} from "@/app/corporate-v2/surfaces/web";
import * as D from "./demo";
import { STATES, type SurfaceState } from "./states";
import "@/app/corporate-v2/tools/gallery.css";

/* Dev-only gallery of the browser surfaces B1 to B4, every state
 * switchable from the coach. ?s=<state> opens one directly. */

const svg = (s: string) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
const MS_ICON = svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 23 23'><rect width='10.9' height='10.9' fill='#f25022'/><rect x='12.1' width='10.9' height='10.9' fill='#7fba00'/><rect y='12.1' width='10.9' height='10.9' fill='#00a4ef'/><rect x='12.1' y='12.1' width='10.9' height='10.9' fill='#ffb900'/></svg>");
const GLOBE_ICON = svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><circle cx='8' cy='8' r='6.5' fill='none' stroke='#5f6368' stroke-width='1.2'/><path d='M1.5 8h13M8 1.5c2 2 2 11 0 13M8 1.5c-2 2-2 11 0 13' fill='none' stroke='#5f6368' stroke-width='1.1'/></svg>");
const NEWS_ICON = svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='#b3121f'/><text x='8' y='12' font-family='Georgia' font-size='11' font-weight='700' fill='#fff' text-anchor='middle'>C</text></svg>");
const OD_ICON = svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path d='M4.2 13h8.3a3 3 0 0 0 .4-6 4 4 0 0 0-7.6-.9A3.5 3.5 0 0 0 4.2 13z' fill='#0f6cbd'/></svg>");
const FIN_ICON = svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='#1f2d3d'/><path d='M5 4v8h6' fill='none' stroke='#fff' stroke-width='1.8'/></svg>");

const FIN_BASE = "https://marlowfenwick.ledgerwell.example/ap";

export default function WebSurfacesGallery({ initial }: { initial: SurfaceState }) {
  const [s, setS] = useState<SurfaceState>(initial);
  const [status, setStatus] = useState<string | null>(null);
  const [clip, setClip] = useState<string>("");
  const [selection, setSelection] = useState<{ text: string; covered: boolean } | null>(null);
  const [signStep, setSignStep] = useState<SignInStep>("email");
  const [fly, setFly] = useState<EdgeFlyout>(null);
  const [dl, setDl] = useState<EdgeDownload>({ ...D.DOWNLOAD, state: "downloading" });
  const [extState, setExtState] = useState<"idle" | "reading" | "done">("idle");
  const [finView, setFinView] = useState<FinView>({ page: "suppliers" });
  const [run, setRun] = useState<FinRun>(D.FIN_RUN);
  const [log, setLog] = useState<string>("");

  useEffect(() => {
    setStatus(null);
    setClip("");
    setSelection(null);
    setLog("");
    setSignStep(s === "signin-password" ? "password" : s === "signin-code" ? "code" : s === "signin-stay" ? "stay" : s === "signin-blank" ? "blank" : "email");
    setFly(s === "downloads" ? "downloads" : s === "extensions" ? "extensions" : s === "ext-popup" || s === "ext-summary" ? { extension: D.EXT_ID } : null);
    setDl({ ...D.DOWNLOAD, state: "downloading" });
    setExtState(s === "ext-summary" ? "done" : "idle");
    setRun(D.FIN_RUN);
    setFinView(
      s === "fin-search" ? { page: "suppliers", query: "Quillmere" }
        : s === "fin-supplier" ? { page: "supplier", id: "bwc" }
          : s === "fin-orders" ? { page: "orders" }
            : s === "fin-order" ? { page: "order", id: "PO-4502" }
              : s === "fin-invoices" ? { page: "invoices" }
                : s === "fin-run" ? { page: "run" }
                  : { page: "suppliers" },
    );
    try { window.history.replaceState(null, "", `?s=${s}`); } catch { /* not writable */ }
  }, [s]);

  const group = s.split("-")[0];
  let tab: BrowserTab;
  let screen: ReactNode;
  let extras = false;

  if (group === "signin") {
    const real = s === "signin-real";
    tab = { id: "t", title: signStep === "blank" ? (real ? D.REAL_SIGNIN_URL : D.FAKE_SIGNIN_URL).replace(/^https:\/\//, "") : "Sign in to your account", icon: signStep === "blank" ? GLOBE_ICON : MS_ICON, url: real ? D.REAL_SIGNIN_URL : D.FAKE_SIGNIN_URL };
    screen = (
      <MicrosoftSignIn
        key={s}
        step={signStep}
        email={D.LEARNER_EMAIL}
        prefillEmail={!real}
        onHover={setStatus}
        onBack={() => setSignStep("email")}
        onSubmit={(step, v) => {
          setLog(`${step}: ${step === "password" ? "\u2022".repeat(v.length) : v}`);
          setSignStep(step === "email" ? "password" : step === "password" ? "code" : step === "code" ? "blank" : "blank");
        }}
      />
    );
  } else if (s === "update" || s === "downloads" || s === "extensions" || s === "ext-popup" || s === "ext-summary") {
    extras = true;
    if (s === "ext-popup" || s === "ext-summary") {
      tab = { id: "t", title: "Brightwell Catering Ltd · Ledgerwell", icon: FIN_ICON, url: `${FIN_BASE}/suppliers/BRI004` };
      screen = <FinanceApp entity={D.FIRM} user={{ name: "Hannah", initials: "H" }} suppliers={D.FIN_SUPPLIERS} orders={D.FIN_ORDERS} invoices={D.FIN_INVOICES} run={run} view={{ page: "supplier", id: "bwc" }} />;
    } else {
      tab = { id: "t", title: "Rail operator adds later trains on weekday evenings | The Evening Courier", icon: NEWS_ICON, url: "https://www.eveningcourier.example/news/transport/later-evening-trains" };
      screen = <FakeUpdatePage site={D.NEWS} popup={s === "update" || s === "downloads" ? D.FAKE_UPDATE : null} buttonHref={D.FAKE_UPDATE_HREF} onHover={setStatus} onButton={() => setLog("Update now clicked")} />;
    }
  } else if (group === "share") {
    const board = s === "share-board";
    tab = { id: "t", title: "My files - OneDrive", icon: OD_ICON, url: "https://marlowfenwick-my.sharepoint.com/personal/hannah_marlowfenwick_example/_layouts/15/onedrive.aspx" };
    screen = (
      <ShareDialog
        key={s}
        itemName={board ? "Board pack, November.pdf" : "Signed contracts 2026"}
        itemKind={board ? "file" : "folder"}
        orgName={D.FIRM}
        initial={board ? D.SHARE_BOARD : D.SHARE_CONTRACTS}
        directory={D.DIRECTORY}
        expiryChoices={D.EXPIRY_CHOICES}
        initialView={s === "share-settings" ? "link-settings" : "share"}
        initialMenu={s === "share-audience" ? "audience" : s === "share-role" ? "link-role" : null}
        onChange={(st) => setLog(`audience ${st.link.audience}, link ${st.link.role}, expires ${st.link.expires ?? "never"}; ${st.people.map((p) => `${p.name} ${p.role}`).join(", ")}`)}
        onCopyLink={() => setLog("Copy link pressed")}
        onShare={(st) => setLog(`Shared: ${st.people.map((p) => p.name).join(", ")}`)}
        onClose={() => setLog("Close pressed")}
      >
        <OneDriveFiles owner="Me" initials="H" files={D.ONEDRIVE_FILES} selected={board ? "Board pack, November.pdf" : "Signed contracts 2026"} />
      </ShareDialog>
    );
    if (s === "share-add") {
      screen = (
        <ShareDialog key="add" itemName="Board pack, November.pdf" itemKind="file" orgName={D.FIRM} initial={{ ...D.SHARE_BOARD, people: D.SHARE_BOARD.people.slice(0, 1) }} directory={D.DIRECTORY} initialView="add" initialAdding={D.DIRECTORY.slice(1)} onShare={(st) => setLog(`Shared: ${st.people.map((p) => p.name).join(", ")}`)}>
          <OneDriveFiles owner="Me" initials="H" files={D.ONEDRIVE_FILES} selected="Board pack, November.pdf" />
        </ShareDialog>
      );
    }
  } else if (group === "pdf") {
    const hidden = s === "pdf-hidden";
    const name = hidden ? "Keld Partners facilities proposal.pdf" : "Incident report REDACTED.pdf";
    tab = { id: "t", title: name, icon: PDF_TAB_ICON, url: `file:///C:/Users/Hannah/Downloads/${encodeURIComponent(name)}` };
    screen = (
      <PdfViewer
        key={s}
        fileName={name}
        pages={hidden ? D.PROPOSAL_PDF : D.REDACTED_PDF}
        initialFind={s === "pdf-find" ? "epilepsy" : undefined}
        onCopy={(t) => setClip(t)}
        onSelectionChange={(text, covered) => setSelection(text ? { text, covered } : null)}
      />
    );
  } else {
    const titles: Record<FinView["page"], string> = { suppliers: "Suppliers", supplier: "Supplier", orders: "Purchase orders", order: "Purchase order", invoices: "Invoices", run: "Payment run" };
    const path = finView.page === "supplier" ? `suppliers/${D.FIN_SUPPLIERS.find((x) => x.id === finView.id)?.code ?? ""}` : finView.page === "order" ? `orders/${finView.id}` : finView.page === "run" ? `payment-runs/${run.id}` : finView.page === "suppliers" && finView.query ? `suppliers?q=${encodeURIComponent(finView.query)}` : finView.page;
    tab = { id: "t", title: `${titles[finView.page]} · Ledgerwell`, icon: FIN_ICON, url: `${FIN_BASE}/${path}` };
    screen = (
      <FinanceApp
        key={s}
        entity={D.FIRM}
        user={{ name: "Hannah", initials: "H" }}
        suppliers={D.FIN_SUPPLIERS}
        orders={D.FIN_ORDERS}
        invoices={D.FIN_INVOICES}
        run={run}
        view={finView}
        onView={setFinView}
        onRunAction={(ids, a) => {
          setRun((r) => ({ ...r, items: r.items.map((i) => (ids.includes(i.id) ? { ...i, status: a === "approve" ? "Approved" : a === "hold" ? "Held" : "Removed" } : i)) }));
          setLog(`${a}: ${ids.join(", ")}`);
        }}
      />
    );
  }

  const frame = (
    <BrowserFrame tabs={[tab]} active="t" initials="H" status={status}>
      {screen}
    </BrowserFrame>
  );

  return (
    <Workstation
      course="CYBER AWARENESS"
      firm={D.FIRM}
      where="Browser surfaces B1 to B4"
      steps={1}
      at={0}
      exitHref="/dev/corporate-v2"
      coach={
        <Coach eyebrow="Review" title="Browser surfaces" task="Pick a state. Everything on the left is live: hover links, type, select text in the PDF, open menus.">
          {Object.entries(STATES).map(([g, items]) => (
            <div key={g}>
              <div className="cv2-label" style={{ marginBottom: 10 }}>{g}</div>
              <div className="gal-seg" role="group">
                {items.map(([id, label]) => (
                  <button key={id} type="button" className={id === s ? "on" : ""} onClick={() => setS(id)}>{label}</button>
                ))}
              </div>
            </div>
          ))}
          {group === "pdf" && (
            <div className="cv2-p" style={{ fontSize: 12.5 }}>
              <div className="cv2-label">Selection</div>
              <div>{selection ? `${selection.covered ? "Touches a covered part. " : ""}${selection.text.slice(0, 140)}` : "Nothing selected"}</div>
              <div className="cv2-label" style={{ marginTop: 8 }}>Last copied</div>
              <div>{clip || "Nothing copied yet"}</div>
            </div>
          )}
          {log && <div className="cv2-p" style={{ fontSize: 12.5 }}><span className="cv2-label">Event </span>{log}</div>}
        </Coach>
      }
    >
      {extras ? (
        <EdgeExtras
          downloads={s === "downloads" || s === "update" ? [dl] : []}
          extensions={s === "extensions" || s === "ext-popup" || s === "ext-summary" ? D.EXTENSIONS : []}
          open={fly}
          onOpen={setFly}
          onDownloadAction={(id, a) => {
            setLog(`download ${a}`);
            setDl((d) => ({ ...d, state: a === "cancel" ? "cancelled" : a === "pause" ? "paused" : a === "resume" ? "downloading" : d.state }));
          }}
          renderPopup={() => (
            <ExtensionPopup
              ext={D.EXTENSIONS[0]}
              pageTitle={tab.title}
              action="Summarise this page"
              state={extState}
              readingText="Reading this page"
              summaryTitle="Summary"
              summary={[
                "Supplier record for Brightwell Catering Ltd, contact Raj Patel on 01632 960552.",
                "Bank details changed on 11 Nov 2026 to sort code 00-00-00, account 0000 5527.",
                "Change confirmed by phone and approved by Tom Hale.",
              ]}
              onRun={() => { setExtState("reading"); window.setTimeout(() => setExtState("done"), 1400); }}
            />
          )}
        >
          {frame}
        </EdgeExtras>
      ) : frame}
    </Workstation>
  );
}

