"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the AI Fluent loop, loaded on demand (the
 * pattern of cleared-m1/SortEntry.tsx): the four tools load
 * next/font/google at import time, which a plain Node test of the registry
 * cannot evaluate. */
const LoopPractice = dynamic(() => import("./LoopPractice"));

export default LoopPractice;
