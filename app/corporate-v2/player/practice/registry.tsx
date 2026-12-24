"use client";

import type { Practise } from "@/app/ai-cleared/engine/types";
import type { PracticeComponent, PracticeEntry, PracticeProps } from "./types";
import PracticePlaceholder from "./Placeholder";
import InboxAdapter, { isShowpieceInbox } from "./InboxAdapter";
import ScenePractice from "@/app/corporate-v2/modules/cyber-m4/ScenePractice";
import CyberM6Payments, { isCyberM6Payments } from "@/app/corporate-v2/modules/cyber-m6/Payments";
import CyberM5Outbox from "@/app/corporate-v2/modules/cyber-m5/Outbox";
import CyberM1Moments from "@/app/corporate-v2/modules/cyber-m1/MomentsPractice";
import CyberM8Reports from "@/app/corporate-v2/modules/cyber-m8/ReportsPractice";
import CyberM3Phone from "@/app/corporate-v2/modules/cyber-m3/PhonePractice";
import CyberM7Calls from "@/app/corporate-v2/modules/cyber-m7/Calls";
import ClearedM1Sort from "@/app/corporate-v2/modules/cleared-m1/SortEntry";
import ClearedM2Paste from "@/app/corporate-v2/modules/cleared-m2/PasteEntry";
import ClearedM4Inspect from "@/app/corporate-v2/modules/cleared-m4/InspectEntry";
import ClearedM5Triage from "@/app/corporate-v2/modules/cleared-m5/TriagePractice";
import ClearedM3Reframe from "@/app/corporate-v2/modules/cleared-m3/ReframeEntry";
import ClearedM6Approvals from "@/app/corporate-v2/modules/cleared-m6/ApprovalsPractice";
import FluentSpot from "@/app/corporate-v2/modules/fluent-check/SpotEntry";
import FluentSources from "@/app/corporate-v2/modules/fluent-check/SourcesEntry";
import FluentLoop from "@/app/corporate-v2/modules/fluent-loop/LoopEntry";
import FluentBins from "@/app/corporate-v2/modules/fluent-library/BinsEntry";
import FluentCheckRun from "@/app/corporate-v2/modules/fluent-checkrun/CheckRunEntry";
import FluentTaskRun from "@/app/corporate-v2/modules/fluent-taskrun/TaskRunEntry";
import FluentWeekRun from "@/app/corporate-v2/modules/fluent-week/WeekRunEntry";
import FluentFileDesk from "@/app/corporate-v2/modules/fluent-files/FileDeskEntry";
import FluentHelper from "@/app/corporate-v2/modules/fluent-helper/HelperEntry";
import FluentSchedule from "@/app/corporate-v2/modules/fluent-schedule/ScheduleEntry";
import FluentBrowse from "@/app/corporate-v2/modules/fluent-browse/BrowseEntry";
import FluentInstruct from "@/app/corporate-v2/modules/fluent-instruct/InstructEntry";

/* Every practice kind the manifests use, mapped to its v2 component. A
 * kind still on the placeholder shows a clearly labelled stand-in. To add
 * one: write a component that takes PracticeProps (./types.ts, documented
 * in ../README.md) and point its kind at it here. */

const placeholder: PracticeEntry = { component: PracticePlaceholder, built: () => false };

/* The inbox showpiece draws Module 2's own eight messages. Any other inbox
 * (none exists today) falls back to the placeholder. */
function InboxEntry(props: PracticeProps) {
  if (props.practise.kind === "inbox" && isShowpieceInbox(props.practise)) {
    return <InboxAdapter {...(props as PracticeProps<Extract<Practise, { kind: "inbox" }>>)} />;
  }
  return <PracticePlaceholder {...props} />;
}

export const PRACTICES: Record<Practise["kind"], PracticeEntry> = {
  /* Cyber Awareness */
  moments: { component: CyberM1Moments as PracticeComponent, built: () => true },
  inbox: { component: InboxEntry as PracticeComponent, ownsShell: isShowpieceInbox, built: isShowpieceInbox },
  phone: { component: CyberM3Phone as PracticeComponent, built: () => true },
  scene: { component: ScenePractice as PracticeComponent, built: () => true },
  outbox: { component: CyberM5Outbox as PracticeComponent, built: () => true },
  payments: { component: CyberM6Payments as PracticeComponent, built: isCyberM6Payments, keeps: true },
  calls: { component: CyberM7Calls as PracticeComponent, built: () => true },
  reports: { component: CyberM8Reports as PracticeComponent, built: () => true },
  /* AI Cleared */
  sandbox: { component: ClearedM2Paste as PracticeComponent, built: () => true },
  sort: { component: ClearedM1Sort as PracticeComponent, built: () => true },
  /* No manifest uses `situations` since Module 3 became `reframe`. */
  situations: placeholder,
  reframe: { component: ClearedM3Reframe as PracticeComponent, built: () => true },
  triage: { component: ClearedM5Triage as PracticeComponent, built: () => true },
  inspect: { component: ClearedM4Inspect as PracticeComponent, built: () => true },
  approvals: { component: ClearedM6Approvals as PracticeComponent, built: () => true },
  /* AI Fluent */
  loop: { component: FluentLoop as PracticeComponent, built: () => true },
  spot: { component: FluentSpot as PracticeComponent, built: () => true },
  sources: { component: FluentSources as PracticeComponent, built: () => true },
  bins: { component: FluentBins as PracticeComponent, built: () => true },
  checkRun: { component: FluentCheckRun as PracticeComponent, built: () => true },
  taskRun: { component: FluentTaskRun as PracticeComponent, built: () => true },
  weekRun: { component: FluentWeekRun as PracticeComponent, built: () => true },
  fileDesk: { component: FluentFileDesk as PracticeComponent, built: () => true },
  helper: { component: FluentHelper as PracticeComponent, built: () => true },
  schedule: { component: FluentSchedule as PracticeComponent, built: () => true },
  browse: { component: FluentBrowse as PracticeComponent, built: () => true },
  instruct: { component: FluentInstruct as PracticeComponent, built: () => true },
};

export function practiceEntry(pr: Practise): PracticeEntry {
  return PRACTICES[pr.kind] ?? placeholder;
}
