"use client";

import dynamic from "next/dynamic";

/* The registry's entry for the inspect practice, loaded on demand (the
 * pattern of cleared-m1/SortEntry.tsx). The four tools load
 * next/font/google at import time, which the player's registry test (plain
 * Node, no font mock) cannot evaluate. */
const InspectPractice = dynamic(() => import("./InspectPractice"));

export default InspectPractice;
