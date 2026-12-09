"use client";

import { useEffect, useState } from "react";
import type { Tool } from "@/app/ai-cleared/engine/types";
import { pickTool, readStoredTool } from "./toolChoice";

/* The tool saved on the learner's record wins, from the first render.
 * Without one, the first render uses the firm's tool (the server cannot
 * see localStorage) and the browser's stored pick takes over straight
 * after mount. Order of preference: toolChoice.ts. */
export function useLearnerTool(firmTool: Tool | undefined, savedTool?: Tool | null): Tool {
  const [tool, setTool] = useState<Tool>(() => savedTool ?? pickTool(null, firmTool));
  useEffect(() => {
    if (savedTool) return;
    setTool(pickTool(readStoredTool(), firmTool));
  }, [firmTool, savedTool]);
  return savedTool ?? tool;
}
