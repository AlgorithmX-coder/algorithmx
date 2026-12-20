"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the schedule practice, loaded on demand as the
 * task run is (fluent-taskrun/TaskRunEntry.tsx). */
const SchedulePractice = dynamic(() => import("./SchedulePractice"));

export default SchedulePractice;
