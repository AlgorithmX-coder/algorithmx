"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the task-run practice, loaded on demand as the
 * sorting practice is (fluent-library/BinsEntry.tsx): the four tools load
 * next/font/google at import time, which the registry test cannot
 * evaluate. */
const TaskRunPractice = dynamic(() => import("./TaskRunPractice"));

export default TaskRunPractice;
