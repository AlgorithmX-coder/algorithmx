import { KIND_LABEL, stageSummary, type StageBarModel } from "./stages";

/* The module's stages under the header: one segment per stage with its name
 * under it, done stages ticked and filled, the current one taller, glowing,
 * bold and marked aria-current="step", and two small captions over the bar
 * saying which stages are for learning and which are hands-on.
 *
 * Showing progress only: nothing here is a link or a button (the course gates
 * on the lesson check, so there is no jumping about).
 *
 * On a narrow screen the names do not fit, so they are kept for screen
 * readers only and one line takes their place: "Stage 3 of 8 · Lesson · Learn".
 * Colours and font come from the module (the world's accent), so each world
 * keeps its own look. Plain CSS scoped under .co-stg, state on data-*. */

export default function StageBar({ model, accent, ink, soft, font }: { model: StageBarModel; accent: string; ink: string; soft: string; font: string }) {
  const n = model.total;
  const currentKind = model.current?.kind;
  return (
    <div className="co-stg" style={{ ["--stg-acc" as string]: accent, ["--stg-ink" as string]: ink, ["--stg-soft" as string]: soft, ["--stg-n" as string]: n, fontFamily: font }}>
      <style>{css}</style>
      <div className="co-stg-groups" aria-hidden="true">
        {model.groups.map((g) =>
          g.kind === "wrap-up" ? null : (
            <span key={g.start} className="co-stg-group" data-kind={g.kind} data-current={g.kind === currentKind ? "" : undefined} style={{ gridColumn: `${g.start + 1} / span ${g.span}` }}>
              {KIND_LABEL[g.kind]}
            </span>
          ),
        )}
      </div>
      <ol className="co-stg-list" aria-label="Module stages">
        {model.stages.map((s) => (
          <li key={s.id} className="co-stg-item" data-kind={s.kind} data-state={s.state} aria-current={s.state === "current" ? "step" : undefined}>
            <span className="co-stg-seg" aria-hidden="true" />
            <span className="co-stg-name">
              {s.state === "done" ? <span className="co-stg-tick" aria-hidden="true">✓ </span> : null}
              {s.label}
              <span className="co-stg-sr">
                {`, ${KIND_LABEL[s.kind].toLowerCase()}`}
                {s.state === "done" ? ", done" : ""}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <p className="co-stg-summary" aria-hidden="true">{stageSummary(model)}</p>
    </div>
  );
}

const css = `
.co-stg{margin-bottom:22px}
.co-stg-groups,.co-stg-list{display:grid;grid-template-columns:repeat(var(--stg-n),minmax(0,1fr));column-gap:6px}
.co-stg-groups{margin-bottom:6px}
.co-stg-group{font-size:10px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--stg-soft);padding-top:5px;border-top:1px solid rgba(255,255,255,.14);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.co-stg-group[data-current]{color:var(--stg-ink);border-top-color:var(--stg-acc)}
.co-stg-list{list-style:none;margin:0;padding:0;align-items:start}
.co-stg-item{display:flex;flex-direction:column;gap:7px;min-width:0}
.co-stg-seg{display:block;height:3px;margin-top:1.5px;border-radius:2px;background:rgba(255,255,255,.10);transition:background .3s}
.co-stg-item[data-state="done"] .co-stg-seg{background:var(--stg-acc)}
.co-stg-item[data-state="current"] .co-stg-seg{height:6px;margin-top:0;background:var(--stg-acc);box-shadow:0 0 9px var(--stg-acc)}
.co-stg-name{font-size:10.5px;line-height:1.2;color:var(--stg-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.co-stg-item[data-state="current"] .co-stg-name{color:var(--stg-ink);font-weight:700}
.co-stg-tick{color:var(--stg-acc)}
.co-stg-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
.co-stg-summary{display:none;margin:8px 0 0;font-size:11px;letter-spacing:.06em;color:var(--stg-soft)}
@media (max-width:600px){
  .co-stg-groups{display:none}
  .co-stg-list{column-gap:4px}
  .co-stg-name{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
  .co-stg-summary{display:block}
}
`;
