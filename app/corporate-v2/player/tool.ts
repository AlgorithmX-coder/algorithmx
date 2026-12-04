"use client";

import { useEffect, useState } from "react";
import type { Tool } from "@/app/ai-cleared/engine/types";
import { pickTool, readStoredTool } from "./toolChoice";

/* The first render uses the firm's tool (the server cannot see
 * localStorage); the learner's stored pick takes over straight after
 * mount. Order of preference: toolChoice.ts. */
export function useLearnerTool(firmTool: Tool | undefined): Tool {
  const [tool, setTool] = useState<Tool>(() => pickTool(null, firmTool));
  useEffect(() => {
    setTool(pickTool(readStoredTool(), firmTool));
  }, [firmTool]);
  return tool;
}
