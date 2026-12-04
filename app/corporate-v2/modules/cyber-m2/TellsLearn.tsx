"use client";

/* Cyber Awareness Module 2, Learn "Forget the typos. Look under the
 * surface." on the v2 player. The left screen is the learner's laptop:
 * Outlook (the shared surface, as Module 1's moments use it) with the five
 * messages the switches are about. Each switch in the coach opens its
 * message and shows, on the real screen, what that tell hides:
 *   1. the sender's hover card, with the address behind the display name;
 *   2. the full profile card, its address selected where the letters swap;
 *   3. the button's true address in Outlook's tooltip and the status line;
 *   4. the share opened: Edge asks for the password again;
 *   5. the reply to the personal address, with Outlook's MailTip.
 * The coach lists the five with the manifest's off and on words. Continue
 * waits until each switch has been flipped once, as in the live player
 * (ClearedPlayer.tsx, the "toggles" screen). */

import "@/app/corporate-v2/inbox/inbox.css";
import "@/app/corporate-v2/modules/cyber-toggles/ct.css";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { SoftwareLearnProps } from "@/app/corporate-v2/player/learn/types";
import { BrowserFrame } from "@/app/corporate-v2/shell/Workstation";
import { OutlookSurface, type ComposeDraft, type MailItem } from "@/app/corporate-v2/surfaces/outlook";
import { MicrosoftSignIn } from "@/app/corporate-v2/surfaces/web";
import { WinDesk, TB_ICON, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { TAB_ICON } from "@/app/corporate-v2/modules/cyber-m8/world";
import { dayLabels } from "@/app/corporate-v2/modules/cyber-m1/logic";
import { buildTells, LOOKALIKE, mailIdOf, REVEALS, SHARE_LINK } from "./logic";

export { isCyberM2Tells } from "./logic";

export default function TellsLearn({ screen, t, learnerName, firm, setCoach }: SoftwareLearnProps<"toggles">) {
  const w = useMemo(() => buildTells({ firmName: firm.name, learnerName }), [firm.name, learnerName]);
  const n = screen.toggles.length;
  const [on, setOn] = useState<boolean[]>(() => screen.toggles.map(() => false));
  const [touched, setTouched] = useState<boolean[]>(() => screen.toggles.map(() => false));
  const [focus, setFocus] = useState(0);
  const [desk, setDesk] = useState<"outlook" | "edge">("outlook");
  /* Bumped by every switch and row: the message opens afresh. */
  const [nonce, setNonce] = useState(0);
  const [day, setDay] = useState<ReturnType<typeof dayLabels> | null>(null);
  useEffect(() => setDay(dayLabels(new Date())), []);
  const done = touched.every(Boolean);
  const root = useRef<HTMLDivElement>(null);

  const flip = useCallback(
    (i: number) => {
      const next = !on[i];
      setOn((o) => o.map((v, j) => (j === i ? next : v)));
      setTouched((o) => o.map((v, j) => (j === i ? true : v)));
      setFocus(i);
      setNonce((k) => k + 1);
      setDesk(REVEALS[i] === "signin" && next ? "edge" : "outlook");
    },
    [on],
  );
  const show = useCallback(
    (i: number) => {
      setFocus(i);
      setNonce((k) => k + 1);
      setDesk(REVEALS[i] === "signin" && on[i] ? "edge" : "outlook");
    },
    [on],
  );

  /* ---- the coach: the five switches, the manifest's words, the gate ---- */
  useEffect(() => {
    setCoach({
      hold: !done,
      body: (
        <div className="ct-sws">
          {screen.toggles.map((g, i) => (
            <section key={i} className="ct-sw" data-on={on[i] ? "1" : "0"} data-focus={focus === i ? "1" : "0"}>
              <button type="button" role="switch" className="ct-switch" aria-checked={on[i]} aria-label={t(g.label)} onClick={() => flip(i)} />
              <button type="button" className="ct-sw-head" onClick={() => show(i)}>
                <b>{t(g.label)}</b>
                <span className="ct-sw-state">{on[i] ? "On" : "Off"}</span>
              </button>
              <p className="ct-sw-says">{t(on[i] ? g.on : g.off)}</p>
            </section>
          ))}
          {!done && <p className="ct-hint">Flip each switch once</p>}
        </div>
      ),
    });
  }, [setCoach, done, on, focus, screen.toggles, flip, show, t]);

  const reveal = on[focus] ? REVEALS[focus] : null;

  /* The two reveals the surface opens only under the pointer: the selected
   * letters in the full card, and the button's tooltip and status line. */
  useEffect(() => {
    const el = root.current;
    if (!el || desk !== "outlook") return;
    if (reveal === "letters") {
      const mail = el.querySelector(".olx-pcf-mail");
      const text = mail?.firstChild;
      if (!text || text.nodeType !== Node.TEXT_NODE) return;
      const at = (text.textContent ?? "").indexOf(LOOKALIKE);
      if (at < 0) return;
      const r = document.createRange();
      r.setStart(text, at);
      r.setEnd(text, at + LOOKALIKE.length);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(r);
      return () => window.getSelection()?.removeAllRanges();
    }
    if (reveal === "link") {
      /* React opens its enter handlers from the pointer leaving the
       * pane for the button, so that is the event sent. After mount:
       * Outlook clears its status line when a message opens. */
      const id = window.setTimeout(() => {
        const btn = el.querySelector<HTMLElement>(".ibo-body-text .ibo-mailbtn");
        const pane = el.querySelector<HTMLElement>(".ibo-read-scroll");
        if (btn && pane) pane.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, relatedTarget: btn, pointerType: "mouse" }));
      }, 80);
      return () => window.clearTimeout(id);
    }
  }, [reveal, focus, desk, nonce]);

  /* ---- the laptop ---- */
  const when = day?.short ?? "";
  const items: MailItem[] = w.mails.map((m) => ({ ...m, when: `${when} ${m.time}`.trim() }));
  const quoted = items[4];
  const replying = reveal === "route";
  const draft: ComposeDraft = {
    from: w.me.address,
    to: w.reply.to,
    cc: [],
    bcc: [],
    subject: w.reply.subject,
    body: [""],
    attachments: [w.reply.attachment],
  };

  const signin = on[3];
  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: signin, active: desk === "edge", onClick: signin ? () => setDesk("edge") : undefined },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true, active: desk === "outlook", onClick: () => setDesk("outlook") },
    { id: "teams", label: "Microsoft Teams", icon: TB_ICON.teams, running: true },
  ];

  let win: ReactNode;
  if (desk === "edge" && signin) {
    win = (
      <BrowserFrame tabs={[{ id: "s", title: "Sign in to your account", icon: TAB_ICON.microsoft, url: SHARE_LINK }]} active="s" initials={learnerName.slice(0, 1).toUpperCase()}>
        <MicrosoftSignIn step="password" email={w.me.address} />
      </BrowserFrame>
    );
  } else {
    win = (
      <OutlookSurface
        /* A switch opens its message afresh, with that reveal open. */
        key={`${focus}:${reveal ?? "-"}:${nonce}`}
        me={w.me}
        module="mail"
        folder="inbox"
        items={items}
        openId={mailIdOf(focus)}
        onOpen={(id) => show(Number(id.slice(1)))}
        people={w.people}
        initialCard={reveal === "card" ? { address: items[0].from.address, full: false } : reveal === "letters" ? { address: items[1].from.address, full: true } : null}
        compose={replying ? { draft, where: "inline", quoted } : null}
      />
    );
  }

  return (
    <div className="ibx-screen ct-m2" ref={root} data-focus={focus} data-reveal={reveal ?? ""} data-n={n}>
      <div className="ibx-monitor">
        <WinDesk apps={apps} time="11:02" date={day?.numeric ?? ""}>
          {win}
        </WinDesk>
      </div>
    </div>
  );
}
