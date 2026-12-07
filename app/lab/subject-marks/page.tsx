/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { AX } from "@/app/components/home-holo/content";
import { ICONS } from "@/app/components/home-holo/fx";
import { SUBJECT_MARKS, type MarkId } from "@/app/components/subject-marks";
import "@/app/components/home-holo/home.css";
import "./lab.css";

/* Mark lab (2026-12-07, local only): the homepage's Cybersecurity and
 * Workplace Skills card heads, once per candidate mark, at full size on the
 * cards' own dark grounds, so the owner can pick from screenshots. The head
 * markup is copied from HomeHolo; the chip takes the icon tile's 72px slot. */

export const metadata: Metadata = {
  title: "Subject mark lab",
  robots: { index: false, follow: false },
};

const C = AX.streams.cyber;
const W = AX.streams.workplace;

function Icon({ name }: { name: keyof typeof ICONS }) {
  return <svg width={34} height={34} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>;
}

function CyberHead({ hex }: { hex: ReactNode }) {
  return <div className="head">{hex}<div><h3>{C.name}</h3><div className="ages">{C.ages}</div><p className="blurb">{C.blurb}</p></div><span className="badge2"><span className="plate"><img src={C.badgeLogo} alt="" /></span>{C.badge}</span></div>;
}

function WorkHead({ hex }: { hex: ReactNode }) {
  return <div className="head">{hex}<div><h3>{W.name}</h3><div className="ages">{W.ages}</div><p className="blurb">{W.blurb}</p></div><span className="badge2">{W.badge}</span></div>;
}

function Row({ id, label, note, blue, children }: { id: string; label: string; note: string; blue?: boolean; children: ReactNode }) {
  return (
    <div className="xsl-row" data-mark={id}>
      <div className="xsl-label"><b>{id}</b> {label}<span>{note}</span></div>
      <article className={blue ? "dossier blue" : "dossier"}>{children}</article>
    </div>
  );
}

const CYBER: MarkId[] = ["C1", "C2", "C3", "C4"];
const WORK: MarkId[] = ["W1", "W2", "W3", "W4"];

export default function SubjectMarkLab() {
  if (process.env.NODE_ENV === "production") notFound();
  const slot = (id: MarkId) => {
    const { Mark } = SUBJECT_MARKS[id];
    return <div className="hex xsm-slot"><Mark size={72} /></div>;
  };
  return (
    <div className="hv4 xsl">
      <main className="wrap">
        <header className="xsl-top">
          <h1>Subject mark lab</h1>
          <p>The two homepage card heads, once per candidate, at real size. Hover C4, W2, W3 and W4 to see their hover motion. On the full homepage, add <code>?marks=C1,W1</code> (any one C and one W) to see a pick in place.</p>
        </header>
        <h2 className="xsl-h">Cybersecurity</h2>
        <Row id="NOW" label="Current" note="The thin shield icon in a rounded tile"><CyberHead hex={<div className="hex"><Icon name="shield" /></div>} /></Row>
        {CYBER.map((id) => <Row key={id} id={id} label={SUBJECT_MARKS[id].name} note={SUBJECT_MARKS[id].note}><CyberHead hex={slot(id)} /></Row>)}
        <h2 className="xsl-h">Workplace Skills</h2>
        <Row id="NOW" label="Current" note="The thin monitor icon in a rounded tile" blue><WorkHead hex={<div className="hex"><Icon name="monitor" /></div>} /></Row>
        {WORK.map((id) => <Row key={id} id={id} label={SUBJECT_MARKS[id].name} note={SUBJECT_MARKS[id].note} blue><WorkHead hex={slot(id)} /></Row>)}
      </main>
    </div>
  );
}
