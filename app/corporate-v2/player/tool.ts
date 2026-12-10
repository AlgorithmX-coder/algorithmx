"use client";

import { useEffect, useState } from "react";
import type { Tool } from "@/app/ai-cleared/engine/types";
import { pickTool, readStoredTool } from "./toolChoice";

/* The first render uses the account's tool if there is one, else the
 * firm's (the server cannot see localStorage); the learner's stored pick
 * takes over straight after mount only when the account has no tool.
 * Order of preference: toolChoice.ts. */
export function useLearnerTool(firmTool: Tool | undefined, accountTool?: Tool): Tool {
  const [tool, setTool] = useState<Tool>(() => pickTool(null, firmTool, accountTool));
  useEffect(() => {
    setTool(pickTool(readStoredTool(), firmTool, accountTool));
  }, [firmTool, accountTool]);
  return tool;
}
