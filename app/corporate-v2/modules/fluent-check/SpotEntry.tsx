"use client";

import dynamic from "next/dynamic";

/* The registry's entry for AI Fluent "spot", loaded on demand (the pattern
 * of cleared-m4/InspectEntry.tsx): the four tools load next/font/google at
 * import time, which the player's registry test cannot evaluate. */
const SpotPractice = dynamic(() => import("./SpotPractice"));

export default SpotPractice;
