"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { trackGoal } from "@/app/lib/plausible";
import { WAIVER_TEXT } from "@/app/lib/cancelWaiver";
import type { BuySkin } from "./buyTheme";

/* The UK's 14-day cancellation step for digital content (Consumer
 * Contracts Regulations 2013, reg. 37): the course may start inside the
 * cancellation period only if the buyer asks for that and acknowledges
 * they lose the right to cancel. The tick is required here and checked
 * again on the server, which records the time on the purchase. Wording
 * agreed by the owner, 2026-11-26; do not change it without them. The words
 * live in app/lib/cancelWaiver.ts, which the confirmation email quotes.
 *
 * Styled by the course's frame (buy.css): the Night Console button on six
 * courses, the door button on AI Fluent and Cyber Awareness. */

export default function BuyForm({
  action,
  price,
  course,
  skin = "night",
}: {
  action: (formData: FormData) => void | Promise<void>;
  price: string;
  course: string;
  skin?: BuySkin;
}) {
  const [ticked, setTicked] = useState(false);
  return (
    <form action={action} onSubmit={() => trackGoal("Checkout Started", { props: { course } })} className="bx-form">
      <label className="bx-waiver" data-ticked={ticked ? "" : undefined}>
        <input type="checkbox" name="waiver" required checked={ticked} onChange={(e) => setTicked(e.target.checked)} />
        <span>{WAIVER_TEXT}</span>
      </label>
      <PayButton price={price} skin={skin} />
    </form>
  );
}

const LOCK = (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 017 0v3" />
  </svg>
);

function PayButton({ price, skin }: { price: string; skin: BuySkin }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" data-track="buy:pay" disabled={pending} className={skin === "door" ? "r8-btn wide bx-paybtn" : "na1-btn bx-paybtn"}>
      {LOCK}
      <span>{pending ? "Opening secure checkout..." : `Pay ${price} securely`}</span>
    </button>
  );
}
