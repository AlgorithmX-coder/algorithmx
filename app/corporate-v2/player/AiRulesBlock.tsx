import type { DataClass } from "@/app/ai-cleared/engine/types";
import { AI_RULES_COPY, aiRuleLines, type AiRulesPanel } from "@/app/lib/firmAiRules";

/* The AI rule in a module's Quick reference (the coach's rules panel).
 * Everyone gets the one standard rule. When a firm's admin named who to
 * ask on the team page, that name replaces "your manager or IT team" in
 * the last line. The four data classes sit under it. The firm is never
 * named (owner, 2026-12-09). */

const CLASSES: DataClass[] = ["P", "I", "C", "R"];

export default function AiRulesBlock({ panel, names, extra }: { panel: AiRulesPanel; names: Record<DataClass, string>; extra?: string }) {
  return (
    <div className="cvp-airules" data-kind="generic">
      <p className="cvp-airules-h">
        <b>{AI_RULES_COPY.genericTitle}</b>
      </p>
      <p>
        {aiRuleLines(panel.askWho).map((line, i) => <span key={i} className="cvp-rule-line">{line}</span>)}
      </p>
      {extra && (
        <p className="cvp-airules-extra">
          <span className="cvp-rule-line">{extra}</span>
        </p>
      )}
      <p className="cvp-classes">
        {CLASSES.map((c) => <span key={c} className="cvp-cls" data-cls={c}>{names[c]}</span>)}
      </p>
    </div>
  );
}
