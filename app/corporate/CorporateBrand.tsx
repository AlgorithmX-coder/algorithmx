"use client";

import ByAlgorithmX from "@/app/components/ByAlgorithmX";
import SecuredShield from "@/app/components/SecuredShield";

/* The Cyber Secured lockup: the animated scanning shield on its dark chip
 * (SecuredShield) beside "CYBER SECURED / by AlgorithmX". The nav flips
 * night<->sand on scroll, so the wordmark uses the nav's tone-aware ink and
 * "SECURED" is a brand blue that reads on both grounds. Passed to the shared
 * Nav as its `brand`, and used by every page that shows the firm product. */
export default function CorporateBrand() {
  return (
    <>
      <SecuredShield />
      <span style={{ display: "flex", flexDirection: "column", gap: 2, lineHeight: 1 }}>
        <span className="corp-wm" style={{ fontFamily: "var(--lv2-font-mono)", fontWeight: 700, fontSize: 14, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--lv2-word-mark, #eaf1ff)" }}>
          CYBER <span className="corp-wm-secured" style={{ color: "#5f8dff" }}>SECURED</span>
        </span>
        <span className="corp-wm-by" style={{ fontFamily: "var(--lv2-font-mono)", fontWeight: 500, fontSize: 8.5, letterSpacing: "0.24em", textTransform: "uppercase", color: "var(--lv2-word-mark, #eaf1ff)", display: "inline-flex", alignItems: "center" }}>
          <ByAlgorithmX wordStyle={{ opacity: 0.6 }} />
        </span>
      </span>
    </>
  );
}
