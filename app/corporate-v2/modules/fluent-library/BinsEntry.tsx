"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the sorting practice, loaded on demand as the
 * reframe practice is (cleared-m3/ReframeEntry.tsx): the four tools load
 * next/font/google at import time, which the registry test cannot
 * evaluate. */
const BinsPractice = dynamic(() => import("./BinsPractice"));

export default BinsPractice;
