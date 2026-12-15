"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the run-the-week practice, loaded on demand as
 * the other library practices are (fluent-library/BinsEntry.tsx): the four
 * tools load next/font/google at import time, which the registry test
 * cannot evaluate. */
const WeekRunPractice = dynamic(() => import("./WeekRunPractice"));

export default WeekRunPractice;
