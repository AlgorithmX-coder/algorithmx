"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the browse practice, loaded on demand as the
 * task run is (fluent-taskrun/TaskRunEntry.tsx). */
const BrowsePractice = dynamic(() => import("./BrowsePractice"));

export default BrowsePractice;
