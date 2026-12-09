"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { certificateEarned } from "@/app/lib/courseCertificate.actions";

/* "Download your certificate", shown only when the server says the
 * learner has one (certificateEarned: the account's own records, never this
 * browser's). Renders nothing until then, and nothing for anyone without
 * one, so it can sit on every finish screen and course home of a course.
 *
 * On a finish screen the unit just finished is still on its way to the
 * server when this first asks, so it asks again a little later (`wait`).
 * The page it links to checks the account again itself. */
export default function CertificateReadyLink({
  course,
  href,
  className,
  style,
  children,
  wait = false,
  attrs,
}: {
  course: "explorers" | "ops" | "desk-ready";
  href: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  /** Ask again after the save this screen just sent has had time to land. */
  wait?: boolean;
  /** Extra data-* attributes a course's button style keys on. */
  attrs?: Record<`data-${string}`, string>;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const timers: number[] = [];
    const ask = () => {
      certificateEarned(course)
        .then((ok) => {
          if (live && ok) setReady(true);
        })
        .catch(() => {
          /* offline or signed out: no link, which is the safe answer */
        });
    };
    ask();
    if (wait) for (const ms of [2500, 6000]) timers.push(window.setTimeout(ask, ms));
    return () => {
      live = false;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [course, wait]);
  if (!ready) return null;
  return (
    <a {...attrs} href={href} className={className} style={style} data-cert="">
      {children}
    </a>
  );
}
