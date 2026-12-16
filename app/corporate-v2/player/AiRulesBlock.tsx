import type { DataClass } from "@/app/ai-cleared/engine/types";
import { AI_RULES_COPY, type AiRulesPanel } from "@/app/lib/firmAiRules";

/* The AI rules in a module's Quick reference (the coach's rules panel).
 * A firm whose admin set rules on the team page gets those, word for word,
 * under "Your company's AI rules"; everyone else gets the one generic
 * rule. The four data classes sit under both. The firm is never named
 * (owner, 2026-12-09); only the admin's own rule text is shown. */

const CLASSES: DataClass[] = ["P", "I", "C", "R"];

export default function AiRulesBlock({ panel, names, extra }: { panel: AiRulesPanel; names: Record<DataClass, string>; extra?: string }) {
  return (
    <div className="cvp-airules" data-kind={panel.kind}>
      <p className="cvp-airules-h">
        <b>{panel.kind === "firm" ? AI_RULES_COPY.firmTitle : AI_RULES_COPY.genericTitle}</b>
      </p>
      {panel.kind === "firm" ? (
        <>
          {panel.approved.length > 0 && (
            <p>
              <b>{AI_RULES_COPY.approved}</b>
              {panel.approved.map((line, i) => <span key={i} className="cvp-rule-line">{line}</span>)}
            </p>
          )}
          {panel.notAllowed.length > 0 && (
            <p>
              <b>{AI_RULES_COPY.notAllowed}</b>
              {panel.notAllowed.map((line, i) => <span key={i} className="cvp-rule-line">{line}</span>)}
            </p>
          )}
          <p>
            <b>{AI_RULES_COPY.ask}</b>
            <span className="cvp-rule-line">{panel.askWho}</span>
          </p>
        </>
      ) : (
        <p>
          {AI_RULES_COPY.generic.map((line, i) => <span key={i} className="cvp-rule-line">{line}</span>)}
        </p>
      )}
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
