"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the sort practice, loaded on demand. The four
 * tools load next/font/google at import time, which the player's registry
 * test (run in plain Node, no font mock) cannot evaluate; loading the
 * practice lazily keeps the registry importable there, and keeps the tool
 * code out of the player's first bundle. */
const SortPractice = dynamic(() => import("./SortPractice"));

export default SortPractice;
