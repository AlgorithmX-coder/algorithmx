"use client";

/**
 * The frame around every state of the buy page, in the course's own look
 * (buyTheme.ts). Six courses use the Night Console of their sign-up page,
 * widened to two columns: what the payment buys on the left, the payment on
 * the right. AI Fluent and Cyber Awareness use their daylight door, whose
 * left side already carries the course, its facts and the price.
 *
 * `summary` is the left column on the Night Console and is ignored on the
 * door. Leave it out for a single-column state (setting up, success).
 */

import { useRef, type ReactNode } from "react";
import NightShell, { type NightLight } from "@/app/components/course-auth/NightShell";
import DoorShell from "@/app/components/course-auth/DoorShell";
import type { BuySkin } from "./buyTheme";
import type { CourseAuthKey } from "@/app/components/course-auth/content";
import "./buy.css";

export default function BuyFrame({
  skin,
  course,
  title,
  sub,
  summary,
  children,
  foot = null,
}: {
  skin: BuySkin;
  course: CourseAuthKey;
  title: string;
  sub: string | null;
  summary?: ReactNode;
  children: ReactNode;
  foot?: ReactNode;
}) {
  const lightRef = useRef<NightLight | null>(null);

  if (skin === "door" && (course === "fluent" || course === "awareness")) {
    return (
      <DoorShell course={course} mode="buy" title={title} sub={sub} foot={foot}>
        <div className="bx bx-door">{children}</div>
      </DoorShell>
    );
  }

  return (
    <NightShell course={course} mode="buy" title={title} sub={sub} lightRef={lightRef} foot={foot}>
      {summary ? (
        <div className="bx bx-grid">
          <div className="bx-summary">{summary}</div>
          <div className="bx-pay">{children}</div>
        </div>
      ) : (
        <div className="bx bx-single">{children}</div>
      )}
    </NightShell>
  );
}
