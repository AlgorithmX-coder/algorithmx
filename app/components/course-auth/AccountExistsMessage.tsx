"use client";

/**
 * The words for an address that already has an AlgorithmX account, met on a
 * sign-up page: "This email already has an AlgorithmX account. Sign in to
 * add Cyber Ops, or reset your password." Both phrases are links. Rendered
 * inside each shell's error line (Night, Door and the bright front door),
 * which style the links.
 */

import Link from "next/link";
import { SHARED } from "./content";

export interface AccountExists {
  /** The course being signed up for; omitted on the generic sign-up. */
  courseName?: string;
  signInHref: string;
  resetHref: string;
}

export default function AccountExistsMessage({ courseName, signInHref, resetHref }: AccountExists) {
  const w = SHARED.errors.accountExists;
  return (
    <>
      {w.lead} <Link href={signInHref}>{w.signIn}</Link> {courseName ? `${w.toAdd} ${courseName}` : w.carryOn}, {w.or}{" "}
      <Link href={resetHref}>{w.reset}</Link>.
    </>
  );
}
