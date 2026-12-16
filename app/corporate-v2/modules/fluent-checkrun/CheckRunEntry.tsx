"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the check-it practice, loaded on demand as the
 * sorting practice is (fluent-library/BinsEntry.tsx): the tool shell loads
 * next/font/google at import time, which the registry test cannot
 * evaluate. */
const CheckRunPractice = dynamic(() => import("./CheckRunPractice"));

export default CheckRunPractice;
