"use client";

import { useEffect, useState } from "react";
import { fetchDoneTopics } from "./legacyDone";
import { PRO_MODULE_COUNT, isProCourseFinished } from "./proCourse";
import { T } from "./tokens";

/* On a finished module's panel: once this was the last module the learner
 * needed, the way to their certificate. Shown only when the account's
 * finished topics, with the ones just finished in this module, make the
 * whole course; the certificate page checks the account again itself. */
export default function ProCertificateCta({ justDone }: { justDone: readonly string[] }) {
  const [done, setDone] = useState<string[] | null>(null);
  useEffect(() => {
    let live = true;
    void fetchDoneTopics().then((d) => { if (live) setDone(d ?? []); });
    return () => { live = false; };
  }, []);
  if (!done || !isProCourseFinished([...done, ...justDone])) return null;
  return (
    <div data-pro-cert="" style={{ margin: "4px 0 16px", padding: "16px 18px", borderRadius: 12, border: `1px solid ${T.primary}`, background: T.primarySoft, display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
      <div style={{ flex: "1 1 260px" }}>
        <div style={{ fontFamily: T.mono, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: T.primary }}>Course complete</div>
        <div style={{ fontSize: 15, color: T.body, marginTop: 4, lineHeight: 1.5 }}>All {PRO_MODULE_COUNT} modules are finished. Your Cyber Pro certificate is ready, with your name, the day you finished and its own serial number.</div>
      </div>
      <a href="/pro/certificate" style={{ display: "inline-flex", alignItems: "center", gap: 8, fontFamily: T.display, fontSize: 14, fontWeight: 700, color: "#fff", textDecoration: "none", background: T.primary, borderRadius: 10, padding: "11px 22px" }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 4v12M6 10l6 6 6-6M4 20h16" /></svg>
        Download your certificate
      </a>
    </div>
  );
}
