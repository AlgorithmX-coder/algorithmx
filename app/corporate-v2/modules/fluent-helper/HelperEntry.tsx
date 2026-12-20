"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the helper practice, loaded on demand as the
 * task run is (fluent-taskrun/TaskRunEntry.tsx). */
const HelperPractice = dynamic(() => import("./HelperPractice"));

export default HelperPractice;
