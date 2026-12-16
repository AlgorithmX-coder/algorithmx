"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the instruct practice, loaded on demand as the
 * task run is (fluent-taskrun/TaskRunEntry.tsx). */
const InstructPractice = dynamic(() => import("./InstructPractice"));

export default InstructPractice;
