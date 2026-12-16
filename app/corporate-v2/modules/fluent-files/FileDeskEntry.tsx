"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the file desk, loaded on demand as the other
 * library practices are (fluent-library/BinsEntry.tsx). */
const FileDeskPractice = dynamic(() => import("./FileDeskPractice"));

export default FileDeskPractice;
