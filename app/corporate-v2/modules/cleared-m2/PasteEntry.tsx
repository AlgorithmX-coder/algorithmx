"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the paste test, loaded on demand (the pattern of
 * cleared-m1/SortEntry.tsx): the four tools load next/font/google at import
 * time, which the player's registry test (plain Node, no font mock) cannot
 * evaluate. */
const PastePractice = dynamic(() => import("./PastePractice"));

export default PastePractice;
