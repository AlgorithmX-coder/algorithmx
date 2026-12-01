"use client";

import Shell from "../shell/Shell";
import m0 from "../modules/m0";

/* The module definitions hold functions (checks) and figures, so they are
 * imported here on the client rather than passed from the server page. */
const MODULES = { m0 } as const;

export default function ModuleV2({ id }: { id: keyof typeof MODULES }) {
  return <Shell mod={MODULES[id]} />;
}
