"use client";

import dynamic from "next/dynamic";

/* The registry's entry for AI Fluent "sources", loaded on demand (the
 * pattern of cleared-m4/InspectEntry.tsx): the four tools load
 * next/font/google at import time, which the player's registry test cannot
 * evaluate. */
const SourcesPractice = dynamic(() => import("./SourcesPractice"));

export default SourcesPractice;
