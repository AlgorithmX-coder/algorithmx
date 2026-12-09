"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the reframe practice, loaded on demand, as the
 * sort practice is (cleared-m1/SortEntry.tsx): the four tools load
 * next/font/google at import time, which the registry test cannot
 * evaluate, and loading lazily keeps the tool code out of the player's
 * first bundle. */
const ReframePractice = dynamic(() => import("./ReframePractice"));

export default ReframePractice;
