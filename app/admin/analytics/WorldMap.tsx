import type { CountryRow } from "@/app/lib/plausibleStats";
import { WORLD_PATHS, WORLD_VIEWBOX } from "./worldPaths";

/* The world, shaded by visitors, like Plausible's Locations map. Pure SVG
 * from pre-rendered path data (worldPaths.ts), so no map library ships to
 * the browser and no client code runs. Five shades of the section colour,
 * by rank: the top fifth of countries take the darkest, and so on down;
 * a country with no visitors stays the panel grey. Each country names its
 * figures in a <title>, which the browser shows on hover. */

const n = (v: number) => v.toLocaleString("en-GB");
const pct = (v: number) => `${Math.round(v * 10) / 10}%`;

/** 4 (darkest) to 0 (lightest) for every country with a visitor. Equal counts share a shade. */
export function shadeSteps(countries: CountryRow[]): Map<string, number> {
  const ranked = countries.filter((c) => c.code && c.visitors > 0).sort((a, b) => b.visitors - a.visitors);
  const steps = new Map<string, number>();
  ranked.forEach((c) => {
    if (steps.has(c.code)) return;
    const first = ranked.findIndex((x) => x.visitors === c.visitors);
    steps.set(c.code, 4 - Math.floor((first * 5) / ranked.length));
  });
  return steps;
}

export default function WorldMap({ countries }: { countries: CountryRow[] }) {
  const byCode = new Map(countries.filter((c) => c.code).map((c) => [c.code, c]));
  const steps = shadeSteps(countries);
  const top = countries.find((c) => c.visitors > 0);
  const summary = top
    ? `World map of visitors by country. Most came from ${top.label}: ${n(top.visitors)} visitors, ${pct(top.percentage)}.`
    : "World map of visitors by country. Nobody recorded in this period yet.";

  return (
    <div className="ad-an-mapwrap">
      <svg className="ad-an-map" viewBox={WORLD_VIEWBOX} role="img" aria-label={summary} preserveAspectRatio="xMidYMid meet">
        {WORLD_PATHS.map((p) => {
          const row = byCode.get(p.code);
          const step = steps.get(p.code);
          const name = row?.label ?? p.name;
          return (
            <path key={p.code} d={p.d} data-step={step}>
              <title>{row && row.visitors > 0 ? `${name}: ${n(row.visitors)} visitors (${pct(row.percentage)})` : `${name}: no visitors`}</title>
            </path>
          );
        })}
      </svg>
      <div className="ad-an-legend" aria-hidden="true">
        <span>Fewer</span>
        {[0, 1, 2, 3, 4].map((s) => (
          <i key={s} data-step={s} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
