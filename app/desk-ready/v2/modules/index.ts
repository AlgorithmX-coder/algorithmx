/* The Desk Ready v2 modules, by id. They hold functions (checks) and
 * figures, so they are imported on the client, never passed from a server
 * page. The list of ids lives in shell/catalogue.ts. */

import m0 from "./m0";
import m1 from "./m1";
import type { ModuleDefV2 } from "../shell/types";
import type { V2Id } from "../shell/catalogue";

export const MODULES: Record<V2Id, ModuleDefV2> = { m0, m1 };
