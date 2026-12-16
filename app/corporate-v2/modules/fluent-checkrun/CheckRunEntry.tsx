"use client";

import dynamic from "next/dynamic";
import type { CheckRunPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";

/* The registry's entry for the check-it practice, loaded on demand as the
 * sorting practice is (fluent-library/BinsEntry.tsx): the tool shell loads
 * next/font/google at import time, which the registry test cannot
 * evaluate. A practice marked device "phone" is drawn as a phone app. */
const CheckRunPractice = dynamic(() => import("./CheckRunPractice"));
const PhoneRun = dynamic(() => import("./PhoneRun"));

export default function CheckRunEntry(props: PracticeProps<CheckRunPractise>) {
  return props.practise.device === "phone" ? <PhoneRun {...props} /> : <CheckRunPractice {...props} />;
}
