/* The live threat globe on the homepage laptop screen (landing lab round 10,
 * screen A, owner pick 2026-11-29) and the analysis console the owner asked to
 * build round it (2026-11-29). Pure geometry, attack schedule and canvas
 * drawing, ported from the lab file; ThreatGlobeScreen.tsx owns the DOM.
 *
 * Everything is laid out on a fixed 620 x 410 stage and the loop is
 * deterministic: attack i launches at OFFS[i] + k * LOOP for every loop k, so
 * any moment can be drawn from the clock alone. */

export const STAGE_W = 620;
export const STAGE_H = 410;
export const LOOP = 20; // seconds

type V3 = [number, number, number];
type Poly = [number, number][];

const D = Math.PI / 180;

/* ---------------- geography (lon, lat) ---------------- */
const LAND: Poly[] = [
  // North America
  [[-168,66],[-162,70],[-156,71.3],[-140,69.6],[-128,70],[-115,68.5],[-95,68.5],[-85,69.5],[-82,66],[-88,64],[-94,59],[-92,57],[-85,55],[-82,52.5],[-79,51.5],[-78,55],[-77,60],[-73,62],[-65,60.5],[-61,56],[-56,52],[-60,48],[-66,45],[-70,43.5],[-70.5,41.5],[-74,40.5],[-76,38],[-76,35],[-81,31.5],[-80,27],[-80.5,25.3],[-82,26.5],[-83,29.5],[-85,30],[-89,30],[-94,29.5],[-97,27.5],[-97.5,24],[-97,21],[-95,18.5],[-91,18.5],[-90.5,21],[-87,21.5],[-88,16],[-84,15.5],[-83,11],[-79.5,9],[-77.5,8],[-80,7.5],[-82,8.2],[-85.5,10],[-87.5,13],[-92,14.5],[-95,16],[-100,17],[-105.5,20],[-105.5,23],[-109,25.5],[-112.5,29],[-114.5,31],[-114,28],[-111.5,25],[-110,23],[-112,24.5],[-114,27.5],[-117,32.5],[-120.5,34.5],[-122.5,37.5],[-124,40.5],[-124,46],[-124.5,48.5],[-127,50.5],[-131,54],[-135,57.5],[-140,59.8],[-146,60.5],[-152,59],[-157,57],[-162,55],[-158,58],[-162,60],[-165,62],[-166,64.5]],
  // Arctic islands, Baffin
  [[-120,74],[-110,77],[-95,80],[-75,82],[-62,82],[-70,78],[-80,74],[-90,72],[-100,73],[-115,71]],
  [[-80,73],[-68,70],[-62,66.5],[-65,63],[-72,63.5],[-78,64.5],[-75,68],[-85,70]],
  // Greenland, Iceland
  [[-73,78],[-60,82],[-40,83.5],[-22,82],[-18,77],[-22,72],[-22,70],[-32,68],[-40,65],[-43,60],[-48,61],[-52,64.5],[-54,68],[-55,71],[-60,76]],
  [[-24,65.5],[-22,66.4],[-16,66.5],[-13.5,65.2],[-15,64.3],[-19,63.4],[-22.5,63.8]],
  // Caribbean
  [[-85,21.8],[-80,23.1],[-75,20.5],[-77.5,19.8],[-81,21.6]],
  [[-74.4,18.5],[-72,19.9],[-68.5,18.5],[-71,17.7]],
  // South America
  [[-77,8],[-72,12],[-63,10.7],[-60,8.5],[-52,5],[-50,1],[-44,-2.5],[-35,-5.5],[-35,-9],[-39,-13.5],[-39,-18],[-41,-22],[-48,-25.5],[-48.5,-28.5],[-53,-34],[-58,-34.5],[-57,-38],[-62,-39],[-65,-42],[-67.5,-46],[-66,-48],[-69,-51],[-68.5,-55],[-72,-54],[-75,-50],[-74,-45],[-73.5,-40],[-71.5,-30],[-70.5,-18.5],[-76,-14],[-80,-7],[-81,-4],[-80,0],[-78.5,2],[-77.5,4]],
  // Eurasia
  [[-9,37],[-9.5,39],[-8.8,42.5],[-8,43.7],[-2,43.4],[-1.4,46],[-2.5,47.3],[-4.7,48.4],[-1.5,48.7],[1.5,50.2],[3,51.2],[4.5,52.5],[5,53.4],[8.5,53.7],[8.6,55.5],[8,57],[10.5,57.7],[10.5,56],[12.5,55.6],[10,54.4],[14,54],[18.5,54.6],[21,55],[21,57],[24,57.3],[24,58.5],[29,59.9],[23,60],[21.5,61],[21.5,63],[25,65],[22,65.8],[19.5,63.6],[17.5,62.3],[17,60.6],[19,59.7],[16.5,57],[14.5,56.2],[13,55.4],[11,58.8],[8,58],[5.5,58.8],[5,61.5],[7,63],[10.5,64.5],[13.5,67.5],[16,69],[19,70.1],[24,71],[28.5,71],[31,70],[33,69.3],[40,67.8],[41,66.4],[33.5,66.5],[35,64.5],[37,63.8],[44,66],[44,68.5],[53,68.5],[59,68.7],[68,69],[66,71.5],[69,73],[73,72],[72.5,68],[78,72],[83,70.5],[87,74.5],[97,76.5],[104,77.7],[113,73.7],[120,73],[129,71.5],[140,72.5],[150,71.5],[160,70],[170,70],[180,69],[180,65],[178,64.5],[172,61],[166,60],[163,57],[160,53],[156.5,51],[156,57],[160,61],[155,59.3],[148,59.3],[143,59.3],[137,54],[141,52],[140,48],[135,43],[130,42.5],[129.5,40],[129,36],[126.5,34.5],[126,37.5],[125,39.5],[121,40.5],[122,39],[118,39],[119.5,37],[122.5,37],[120.5,35],[121.8,31],[122,29],[119.5,25.5],[117,23.5],[113,22],[110,21.5],[110.5,20.5],[108.5,21.5],[106.5,20],[106.5,18],[109,15],[109,12],[105,8.6],[105,10.5],[103,10.5],[100.5,13.5],[100,12],[99.3,9.5],[100.3,7],[102,6],[103.5,2],[101,3],[98.5,8],[98.5,13],[97.5,16.5],[94.5,16],[94.5,18.5],[92,21],[90,22],[87,21.5],[86.5,20],[84,18],[80.3,15.5],[80,10.5],[77.5,8],[76.5,9.5],[74.5,14],[73,17.5],[72.8,21],[70,22.5],[68.5,23.5],[66.5,25.3],[61.5,25.2],[57.5,25.7],[56.5,27],[54,26.7],[51.5,27.8],[50,30],[48,30],[48.5,28],[50,26],[51.5,24.2],[54,24.2],[56,26.2],[56.5,24],[59.8,22.5],[58,20],[55,17],[52,16],[48,14],[45,13],[43.3,12.7],[42.5,15],[40,20.5],[38.5,23.5],[35,28],[34.5,29.5],[33.5,28],[32.5,30],[32.3,31.2],[34.5,31.5],[35,33],[36,35.5],[36,36.8],[32,36.2],[30,36.3],[27.5,37],[26.3,39],[26.5,40.3],[24,40.8],[23,40],[24,38],[22.5,36.5],[21,38.5],[19.5,41.5],[19,42.5],[15.5,44],[13.7,45.6],[12.3,45.3],[12.5,44],[14,42],[16,41.5],[18.5,40.2],[16.5,39.5],[17,38.9],[15.7,37.9],[15.6,40],[12,41.8],[10.5,43],[8.5,44.4],[6,43.1],[3,43.3],[3.2,41.9],[0.5,40.5],[-0.3,39.4],[0.2,38.7],[-0.8,37.6],[-2.2,36.7],[-5,36.5],[-6,36.2],[-7,37.2]],
  // Med islands, Arctic islands
  [[8.2,39],[9.7,39.2],[9.6,43],[8.6,42.5],[8.4,40.6]],
  [[12.4,38],[15.6,38.2],[15,36.7]],
  [[11,78.5],[16,80],[27,80],[22,77.5],[16,76.5]],
  [[52,71],[57,75.5],[69,77],[60,74],[55,71.5]],
  // Ireland (the UK parts are drawn separately)
  [[-6,52.2],[-6.2,53.9],[-5.6,54.6],[-6.3,55.3],[-7.5,55.3],[-8.5,54.6],[-10,54.2],[-9.5,53],[-10.3,52],[-9.5,51.5],[-8,51.7]],
  // Africa, Madagascar
  [[-17,21],[-16,24],[-13,27.5],[-10,29.5],[-9.6,31.5],[-6.8,34],[-5.9,35.8],[-2,35.1],[3,36.8],[10,37.3],[11,35.5],[10.2,34],[11.5,33],[15.3,32.3],[19.5,30.5],[20.5,32.5],[23,32.7],[25,31.7],[29,30.9],[32.3,31.2],[32.5,30],[33.5,28],[35.5,24],[37.3,21],[38.6,18],[39.7,15.5],[41.7,13.5],[43.3,12],[44,10.5],[51.2,11.8],[51,10.4],[49.5,6],[47.5,3.5],[44,-0.5],[40,-3],[39.3,-6],[40.4,-11],[40.6,-15],[37,-17.5],[35.2,-22],[35.5,-24],[32.8,-26],[32.5,-29],[30.5,-31],[27.5,-33.5],[22.5,-34],[20,-34.8],[18.4,-34],[18,-31.5],[16.5,-28.5],[15,-26],[14.4,-22.5],[11.8,-17.5],[13.6,-12],[13.2,-9],[12,-6],[11.8,-3.5],[9.3,-0.5],[9.5,2.5],[9.7,4],[8.5,4.5],[6,4.3],[4.5,6.3],[1.6,6.2],[-2,4.7],[-4.5,5.2],[-7.5,4.4],[-10,5.9],[-13,7.8],[-15,10.8],[-17,14.7],[-16.5,16.5],[-16,19]],
  [[49.3,-12],[50.5,-15.5],[49.5,-17],[47.5,-25],[45,-25.3],[43.5,-22],[44.3,-16.5],[47,-14.7]],
  // Asia islands
  [[79.8,9.8],[81.8,7.5],[81.3,6.2],[80,6.2]],
  [[130,31.5],[131.5,31.5],[132,33.8],[135,33.5],[137,34.5],[140,35],[141,37],[142,40],[141.5,41.5],[140,40.5],[139.5,38.5],[137,37],[136,35.7],[133,35.5],[130.8,34]],
  [[140,41.5],[141.5,42.5],[143.5,42],[145.5,43.3],[142,45.5],[140,43.3]],
  [[120,18.5],[122.3,18.4],[122,14],[124,12.5],[126,9.5],[125.5,6],[123.5,7.5],[122,7],[121,10],[120,14.5]],
  [[95.3,5.6],[98,4],[103.5,-1],[106,-3.5],[106,-6],[104.5,-5.8],[102,-3.5],[100.3,-0.5],[98.5,1.8]],
  [[109,1.5],[110,-1.5],[111,-3],[114.5,-4],[116.5,-3.5],[118,1],[119,5],[117,7],[115.5,5],[113,3],[110.5,2]],
  [[105.5,-6.8],[108,-6.3],[111,-6.5],[114.5,-7.7],[114.5,-8.7],[110,-8.2],[106,-7.5]],
  [[131,-1.3],[134,-1],[138,-1.7],[141,-2.6],[145,-4],[148,-6],[150,-10.5],[147,-10],[144,-7.6],[142,-9],[139,-8.2],[138,-6.5],[135,-4.4],[132,-3.5]],
  // Australia, New Zealand
  [[114,-22],[114,-26.5],[115,-34],[118,-35],[123,-34],[129,-31.6],[134,-32.5],[137.7,-35.5],[140,-37.8],[144,-38.5],[147,-37.8],[150,-37.5],[153,-31],[153.5,-25],[150.5,-22.5],[146,-19],[145.5,-15],[143.5,-14],[142.5,-10.7],[141.5,-13],[141.5,-17],[139.5,-17.5],[136.5,-15.8],[136,-12],[132,-11.3],[129.5,-15],[126,-14],[122,-17.5],[121,-19.5],[117,-20.7]],
  [[172.7,-34.5],[174.5,-36.5],[178.5,-37.7],[176.8,-40],[175,-41.6],[172.7,-40.5],[171,-42.5],[166.5,-46],[169,-46.6],[171.5,-44],[174,-41.7],[173,-40.5],[174.7,-38]]
];
const WATER: Poly[] = [
  [[28,41.5],[28,43.5],[29.7,45.3],[31.5,46.5],[33.5,44.5],[36,45.3],[38,47],[39.5,47],[38,45],[41.5,41.5],[36,41.7],[31,41.1]],
  [[47,45],[50,46.8],[53,47],[53,45],[51,44.5],[53,42],[53,40],[54,37],[51,36.7],[49,38],[49.5,40.5],[47.5,43]]
];
const UKP: Poly[] = [
  [[-5.7,50.05],[-3.5,50.3],[-1,50.7],[1.4,51.2],[1.7,52.6],[0.3,53.4],[-0.4,54.3],[-1.6,55.6],[-2.1,57.5],[-1.8,57.6],[-3.5,57.7],[-3.1,58.6],[-5,58.6],[-5.7,57.5],[-5.5,56.2],[-6,55.3],[-4.8,54.8],[-3.2,54.9],[-3.4,54.3],[-3,53.4],[-4.6,53.3],[-4.2,52.8],[-4.1,52.2],[-5.3,51.8],[-4.2,51.5],[-3,51.5],[-4.3,51.2]],
  [[-5.5,54.3],[-6,55.25],[-7.3,55.3],[-8.1,54.5],[-7,54.1],[-6,54]]
];

function inPoly(lon: number, lat: number, poly: Poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function inAny(lon: number, lat: number, set: Poly[]) { for (let k = 0; k < set.length; k++) if (inPoly(lon, lat, set[k])) return true; return false; }
function vec(lat: number, lon: number): V3 { const c = Math.cos(lat * D); return [c * Math.sin(lon * D), Math.sin(lat * D), c * Math.cos(lon * D)]; }

const UK = vec(53.6, -2.2);

export interface Geo { landPts: V3[]; landNear: number[]; oceanPts: V3[]; ukPts: V3[] }
let geoCache: Geo | null = null;

/** The dot clouds. Built once on first use (tens of milliseconds), never on the server. */
export function buildGeo(): Geo {
  if (geoCache) return geoCache;
  const landPts: V3[] = [], landNear: number[] = [], oceanPts: V3[] = [], ukPts: V3[] = [];
  let step = 1.8, lat: number, lon: number, ls: number;
  for (lat = -82; lat <= 84; lat += step) {
    ls = step / Math.max(0.12, Math.cos(lat * D));
    for (lon = -180; lon < 180; lon += ls) {
      if (inAny(lon, lat, UKP)) continue;
      if (inAny(lon, lat, LAND) && !inAny(lon, lat, WATER)) {
        const v = vec(lat, lon); landPts.push(v);
        const cd = v[0] * UK[0] + v[1] * UK[1] + v[2] * UK[2];
        landNear.push(Math.max(0, 1 - Math.acos(Math.min(1, cd)) / (16 * D)));
      }
    }
  }
  step = 3.6;
  for (lat = -80; lat <= 80; lat += step) {
    ls = step / Math.max(0.15, Math.cos(lat * D));
    for (lon = -180; lon < 180; lon += ls) if (!inAny(lon, lat, LAND)) oceanPts.push(vec(lat, lon));
  }
  step = 0.62;
  for (lat = 49.8; lat <= 59; lat += step) {
    ls = step / Math.cos(lat * D);
    for (lon = -8.4; lon <= 2; lon += ls) if (inAny(lon, lat, UKP)) ukPts.push(vec(lat, lon));
  }
  geoCache = { landPts, landNear, oceanPts, ukPts };
  return geoCache;
}

/* ---------------- attacks ---------------- */
/** Attack kinds, round-robin: 0 phishing, 1 password, 2 deepfake. The labels live in content.ts. */
export const THREAT_KINDS = 3;
const OFFS = [0, 1.6, 3.1, 4.9, 6.4, 7.8, 9.7, 11.2, 12.6, 14.5, 16.0, 17.6];
const ORIGINS: [number, number][] = [
  [40.7, -74], [-1.3, 36.8], [43.7, -79.4], [24.7, 46.7], [-23.5, -46.6], [6.5, 3.4], [19, 72.8],
  [41.9, -87.6], [25.2, 55.3], [14.7, -17.4], [10.5, -66.9], [35.7, 51.4], [-4.3, 15.3],
];
const SHIELD = 10.5 * D;
/** Seconds before a block when the reticle locks on and the console reads "analysing". */
export const LOCK = 0.55;
/** Seconds after a block that the console shows it as cleared. */
export const HOLD = 0.45;

function slerp(a: V3, b: V3, ang: number, s: number): V3 {
  const so = Math.sin(ang), wa = Math.sin((1 - s) * ang) / so, wb = Math.sin(s * ang) / so;
  return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb];
}
function angle(a: V3, b: V3) { return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))); }
function seeded(n: number) { let s = n * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
function ease(u: number) { return u * u * (3 - 2 * u) * 0.45 + u * 0.55; }
const mod = (x: number, m: number) => ((x % m) + m) % m;
const TAU = 2 * Math.PI;

export interface Attack { off: number; o: V3; e: V3; th: number; flight: number; h: number; type: number; sparks: [number, number, number, number][] }

export type ScanState = "scanning" | "found" | "cleared";
export interface Status {
  /** scanning: nothing close; found: an attack is about to hit the shield; cleared: one was just blocked. */
  state: ScanState;
  /** The attack the console is reacting to, or -1. */
  attack: number;
  /** Its kind, or -1. */
  type: number;
  /** Seconds to the block (found) or since it (cleared). */
  dt: number;
}

export interface GlobeLayout { cx: number; cy: number; r: number }

export interface ThreatGlobe {
  attacks: Attack[];
  /** The reduced-motion still: one block just landing, another attack in flight, every panel busy. */
  stillT: number;
  /** Blocks landed from the start of the clock up to T. */
  impactsUpTo(T: number): number;
  /** The kinds of the last `count` blocks before T, newest first. */
  lastTypes(T: number, count: number): number[];
  /** Blocks that land in (prevT, curT], oldest first, as [time, kind]. */
  hitsBetween(prevT: number, curT: number): [number, number][];
  /** What the analysis console shows at T. Periodic in LOOP. */
  status(T: number): Status;
  /** Fill of each attack-type bar at T, 0 to 1: a slow breath plus a notch per block of that kind that fades. */
  bars(T: number): number[];
  render(ctx: CanvasRenderingContext2D, T: number, geo: Geo): void;
  renderTraffic(ctx: CanvasRenderingContext2D, T: number, w: number, h: number): void;
  renderScan(ctx: CanvasRenderingContext2D, T: number, w: number, h: number): void;
}

/** The lab drew the globe at (310, 246) with radius 180; the console screen passes a smaller one. */
export function createThreatGlobe(layout: GlobeLayout = { cx: 310, cy: 246, r: 180 }): ThreatGlobe {
  const CX = layout.cx, CY = layout.cy, R = layout.r;
  /* dot and effect sizes follow the radius part of the way, so a smaller globe keeps its sparkle */
  const KS = 0.5 + 0.5 * (R / 180);

  const view = { sl: 0, cl: 1, sp: 0, cp: 1 };
  function setView(t: number) {
    const ph = (TAU * mod(t, LOOP)) / LOOP;
    const lam = (-8 + 26 * Math.sin(ph)) * D, phi = (40 + 2.5 * Math.cos(ph)) * D;
    view.sl = Math.sin(lam); view.cl = Math.cos(lam); view.sp = Math.sin(phi); view.cp = Math.cos(phi);
  }
  const P: V3 = [0, 0, 0];
  function proj(x: number, y: number, z: number, r: number) {
    const x1 = x * view.cl - z * view.sl, z1 = x * view.sl + z * view.cl;
    const y2 = y * view.cp - z1 * view.sp, z2 = y * view.sp + z1 * view.cp;
    P[0] = CX + R * r * x1; P[1] = CY - R * r * y2; P[2] = z2;
    return P;
  }

  /* the schedule: each attack picks an origin that stays on the visible face for its whole flight */
  const ATT: Attack[] = [];
  let oi = 0;
  for (let i = 0; i < OFFS.length; i++) {
    let tries = 0, v: V3, flight: number, okp: boolean;
    do {
      const o = ORIGINS[oi % ORIGINS.length]; oi++; v = vec(o[0], o[1]);
      const th = angle(v, UK);
      flight = 1.8 + 0.8 * Math.min(1, th / (Math.PI / 2));
      setView(OFFS[i]); const z0 = proj(v[0], v[1], v[2], 1)[2];
      setView(OFFS[i] + flight); const z1 = proj(v[0], v[1], v[2], 1)[2];
      okp = z0 > 0.28 && z1 > 0.22 && th > 34 * D;
    } while (!okp && ++tries < ORIGINS.length);
    const thAll = angle(v, UK);
    const end = slerp(v, UK, thAll, 1 - SHIELD / thAll);
    const sparks: [number, number, number, number][] = [], rnd = seeded(i + 3);
    for (let k = 0; k < 22; k++) sparks.push([(rnd() - 0.5) * 2.6, 50 + rnd() * 100, 0.5 + rnd() * 0.45, 1.4 + rnd() * 1.3]);
    ATT.push({ off: OFFS[i], o: v, e: end, th: angle(v, end), flight, h: 0.06 + (0.3 * thAll) / (Math.PI / 2), type: i % THREAT_KINDS, sparks });
  }
  const N = ATT.length;
  const IMP = ATT.map((a) => a.off + a.flight);

  function impactsUpTo(T: number) {
    let n = 0;
    for (let i = 0; i < N; i++) { const d = IMP[i]; if (T >= d) n += Math.floor((T - d) / LOOP) + 1; }
    return n;
  }
  function lastTypes(T: number, count: number) {
    const out: number[] = [];
    let k = Math.floor(T / LOOP) + 1;
    while (out.length < count && k > -3) {
      for (let i = N - 1; i >= 0 && out.length < count; i--) if (k * LOOP + IMP[i] <= T) out.push(ATT[i].type);
      k--;
    }
    while (out.length < count) out.push(out.length % THREAT_KINDS);
    return out;
  }
  function hitsBetween(prevT: number, curT: number) {
    const k0 = Math.floor(prevT / LOOP), k1 = Math.floor(curT / LOOP), hits: [number, number][] = [];
    for (let k = k0 - 1; k <= k1; k++) for (let i = 0; i < N; i++) {
      const d = k * LOOP + IMP[i];
      if (d > prevT && d <= curT) hits.push([d, ATT[i].type]);
    }
    return hits.sort((x, y) => x[0] - y[0]);
  }
  function shieldFlash(T: number) {
    let f = 0;
    const k0 = Math.floor(T / LOOP);
    for (let k = k0 - 1; k <= k0; k++) for (let i = 0; i < N; i++) {
      const age = T - (k * LOOP + IMP[i]);
      if (age >= 0 && age < 0.7) f = Math.max(f, 1 - age / 0.7);
    }
    return f * f;
  }

  /* ---------------- the console's shared reading of the timeline ---------------- */
  function status(T: number): Status {
    let ni = -1, next = Infinity, li = -1, since = Infinity;
    for (let i = 0; i < N; i++) {
      const until = mod(IMP[i] - T, LOOP);
      if (until < next) { next = until; ni = i; }
      const ago = until === 0 ? 0 : LOOP - until;
      if (ago < since) { since = ago; li = i; }
    }
    if (since < HOLD) return { state: "cleared", attack: li, type: ATT[li].type, dt: since };
    if (next < LOCK) return { state: "found", attack: ni, type: ATT[ni].type, dt: next };
    return { state: "scanning", attack: -1, type: -1, dt: 0 };
  }

  const BAR_BASE = [0.5, 0.4, 0.32];
  function bars(T: number) {
    const out = BAR_BASE.map((b, j) => b + 0.035 * Math.sin((TAU * (2 + j) * T) / LOOP + j * 1.9));
    const k0 = Math.floor(T / LOOP);
    for (let k = k0 - 3; k <= k0; k++) for (let i = 0; i < N; i++) {
      const age = T - (k * LOOP + IMP[i]);
      if (age < 0) continue;
      const rise = Math.min(1, age / 0.35);
      out[ATT[i].type] += 0.12 * rise * (2 - rise) * Math.exp(-age / 5);
    }
    return out.map((v) => Math.max(0.05, Math.min(1, v)));
  }

  /* ---------------- drawing ---------------- */
  const LAND_BUCKETS = 9;
  const landCol: string[] = [];
  {
    // blue to cyan to near-white as brightness rises
    const stops = [[95, 141, 255], [0, 229, 255], [200, 250, 255]];
    for (let b = 0; b < LAND_BUCKETS; b++) {
      const q = b / (LAND_BUCKETS - 1);
      let c: number[];
      if (q < 0.6) { const u = q / 0.6; c = stops[0].map((v, k) => Math.round(v + (stops[1][k] - v) * u)); }
      else { const w = (q - 0.6) / 0.4; c = stops[1].map((v, k) => Math.round(v + (stops[2][k] - v) * w)); }
      landCol.push(`rgba(${c[0]},${c[1]},${c[2]},${(0.34 + 0.66 * q).toFixed(3)})`);
    }
  }
  const bucketX: number[][] = [], bucketY: number[][] = [], bucketS: number[][] = [];
  for (let bi = 0; bi < LAND_BUCKETS; bi++) { bucketX.push([]); bucketY.push([]); bucketS.push([]); }

  let ctx!: CanvasRenderingContext2D;

  function drawOrbit(t: number, front: boolean) {
    const a = 1.24 * R, b = 0.3 * R, rot = -13 * D;
    ctx.save(); ctx.translate(CX, CY - 6 * KS); ctx.rotate(rot);
    ctx.beginPath();
    if (front) ctx.ellipse(0, 0, a, b, 0, 0.02, Math.PI - 0.02); else ctx.ellipse(0, 0, a, b, 0, Math.PI, 2 * Math.PI);
    ctx.strokeStyle = front ? "rgba(0,229,255,.22)" : "rgba(0,229,255,.1)"; ctx.lineWidth = 1; ctx.stroke();
    const sa = (TAU * (t % (LOOP / 2))) / (LOOP / 2);
    const inFront = Math.sin(sa) > 0;
    if (inFront === front) {
      const sx = a * Math.cos(sa), sy = b * Math.sin(sa);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 10);
      g.addColorStop(0, front ? "rgba(139,123,255,.9)" : "rgba(139,123,255,.35)"); g.addColorStop(1, "rgba(139,123,255,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 10, 0, 7); ctx.fill();
      ctx.fillStyle = front ? "#e8e4ff" : "rgba(232,228,255,.4)"; ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  /* HUD dressing: a ring of ticks turning once a loop just outside the globe */
  function drawTickRing(t: number) {
    const r0 = R * 1.1, spin = (TAU * mod(t, LOOP)) / LOOP;
    ctx.save(); ctx.translate(CX, CY); ctx.rotate(spin);
    ctx.lineWidth = 1;
    for (let k = 0; k < 72; k++) {
      if (k % 18 > 14) continue; // four gaps, so the turning reads
      const a = (k / 72) * TAU, long = k % 6 === 0, r1 = r0 + (long ? 7 : 3.5);
      ctx.strokeStyle = long ? "rgba(0,229,255,.42)" : "rgba(0,229,255,.2)";
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(0,229,255,.12)";
    ctx.beginPath(); ctx.arc(0, 0, r0 - 4, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  function drawGlobeBody() {
    // halo
    const g = ctx.createRadialGradient(CX, CY, R * 0.85, CX, CY, R * 1.38);
    g.addColorStop(0, "rgba(0,229,255,.16)"); g.addColorStop(0.35, "rgba(95,141,255,.08)"); g.addColorStop(1, "rgba(95,141,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(CX, CY, R * 1.4, 0, 7); ctx.fill();
    // disc
    const d = ctx.createRadialGradient(CX - R * 0.35, CY - R * 0.45, R * 0.1, CX, CY, R);
    d.addColorStop(0, "#10325a"); d.addColorStop(0.55, "#0a2240"); d.addColorStop(1, "#071a33");
    ctx.fillStyle = d; ctx.beginPath(); ctx.arc(CX, CY, R, 0, 7); ctx.fill();
    // rim light
    const rim = ctx.createRadialGradient(CX, CY, R * 0.82, CX, CY, R);
    rim.addColorStop(0, "rgba(0,229,255,0)"); rim.addColorStop(1, "rgba(0,229,255,.22)");
    ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(CX, CY, R, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(0,229,255,.45)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(CX, CY, R, 0, 7); ctx.stroke();
  }

  function drawGraticule() {
    ctx.strokeStyle = "rgba(0,229,255,.07)"; ctx.lineWidth = 0.8; ctx.beginPath();
    let lon: number, lat: number, p: V3, pen: boolean;
    for (lon = -180; lon < 180; lon += 30) {
      pen = false;
      for (lat = -84; lat <= 84; lat += 4) {
        const v = vec(lat, lon); p = proj(v[0], v[1], v[2], 1);
        if (p[2] > 0) { if (pen) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); pen = true; } else pen = false;
      }
    }
    for (lat = -60; lat <= 60; lat += 30) {
      pen = false;
      for (lon = -180; lon <= 180; lon += 4) {
        const w = vec(lat, lon); p = proj(w[0], w[1], w[2], 1);
        if (p[2] > 0) { if (pen) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); pen = true; } else pen = false;
      }
    }
    ctx.stroke();
  }

  function drawDots(geo: Geo) {
    const { oceanPts, landPts, landNear } = geo;
    let i: number, p: V3, v: V3;
    // ocean
    const od = 0.8 * KS;
    ctx.fillStyle = "rgba(0,229,255,.11)"; ctx.beginPath();
    for (i = 0; i < oceanPts.length; i++) {
      v = oceanPts[i]; p = proj(v[0], v[1], v[2], 1);
      if (p[2] > 0.05) { ctx.moveTo(p[0] + od, p[1]); ctx.arc(p[0], p[1], od, 0, 6.3); }
    }
    ctx.fill();
    // land, bucketed by brightness
    for (let b = 0; b < LAND_BUCKETS; b++) { bucketX[b].length = 0; bucketY[b].length = 0; bucketS[b].length = 0; }
    for (i = 0; i < landPts.length; i++) {
      v = landPts[i]; p = proj(v[0], v[1], v[2], 1);
      if (p[2] <= 0.02) continue;
      const br = Math.min(1, 0.08 + 0.78 * p[2] + 0.5 * landNear[i]);
      const bk = Math.min(LAND_BUCKETS - 1, Math.floor(br * LAND_BUCKETS));
      bucketX[bk].push(p[0]); bucketY[bk].push(p[1]); bucketS[bk].push((0.7 + 0.75 * p[2]) * KS);
    }
    for (let b = 0; b < LAND_BUCKETS; b++) {
      const xs = bucketX[b]; if (!xs.length) continue;
      const ys = bucketY[b], ss = bucketS[b];
      ctx.fillStyle = landCol[b]; ctx.beginPath();
      for (i = 0; i < xs.length; i++) { ctx.moveTo(xs[i] + ss[i], ys[i]); ctx.arc(xs[i], ys[i], ss[i], 0, 6.3); }
      ctx.fill();
    }
  }

  function ringPts(center: V3, rad: number, lift: number) {
    // circle of angular radius rad around a unit vector, lifted to radius lift
    const c = center, a: V3 = [0, 1, 0];
    let t1: V3 = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
    const n1 = Math.hypot(t1[0], t1[1], t1[2]); t1 = [t1[0] / n1, t1[1] / n1, t1[2] / n1];
    const t2: V3 = [c[1] * t1[2] - c[2] * t1[1], c[2] * t1[0] - c[0] * t1[2], c[0] * t1[1] - c[1] * t1[0]];
    const out: [number, number][] = [], cr = Math.cos(rad), sr = Math.sin(rad);
    for (let k = 0; k <= 48; k++) {
      const th = (k / 48) * TAU, ct = Math.cos(th), st = Math.sin(th);
      const x = c[0] * cr + (t1[0] * ct + t2[0] * st) * sr, y = c[1] * cr + (t1[1] * ct + t2[1] * st) * sr, z = c[2] * cr + (t1[2] * ct + t2[2] * st) * sr;
      const p = proj(x, y, z, lift); out.push([p[0], p[1]]);
    }
    return out;
  }
  function strokePts(pts: [number, number][]) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke(); }

  function drawUK(t: number, flash: number, geo: Geo) {
    const u = proj(UK[0], UK[1], UK[2], 1);
    let ux = u[0], uy = u[1];
    const breathe = 0.5 + 0.5 * Math.sin((t * TAU) / 2.5);
    const gr = 46 * KS;
    const g = ctx.createRadialGradient(ux, uy, 0, ux, uy, gr);
    g.addColorStop(0, `rgba(160,245,255,${(0.3 + 0.12 * breathe + 0.25 * flash).toFixed(3)})`);
    g.addColorStop(0.5, `rgba(0,229,255,${(0.1 + 0.1 * flash).toFixed(3)})`);
    g.addColorStop(1, "rgba(0,229,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ux, uy, gr, 0, 7); ctx.fill();
    ctx.fillStyle = "#eafcff"; ctx.beginPath();
    const ukPts = geo.ukPts, ud = 1.25 * KS;
    for (let i = 0; i < ukPts.length; i++) {
      const v = ukPts[i], p = proj(v[0], v[1], v[2], 1);
      ctx.moveTo(p[0] + ud, p[1]); ctx.arc(p[0], p[1], ud, 0, 6.3);
    }
    ctx.fill();
    // pulse marker
    const u2 = proj(UK[0], UK[1], UK[2], 1); ux = u2[0]; uy = u2[1];
    for (let r = 0; r < 2; r++) {
      const q = (t / 2 + r * 0.5) % 1;
      ctx.strokeStyle = `rgba(200,250,255,${(0.6 * (1 - q)).toFixed(3)})`; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(ux, uy, (8 + q * 22) * KS, 0, 7); ctx.stroke();
    }
  }

  function drawShield(t: number, flash: number) {
    const spin = t * 0.6;
    ctx.save();
    // dome rings
    const rings = [[SHIELD, 1.0, 1], [SHIELD * 0.78, 1.022, 0.6], [SHIELD * 0.45, 1.036, 0.4]];
    for (let k = 0; k < rings.length; k++) {
      const pts = ringPts(UK, rings[k][0], rings[k][1]);
      const a = (0.5 + 0.5 * flash) * rings[k][2];
      ctx.strokeStyle = `rgba(0,229,255,${a.toFixed(3)})`;
      ctx.lineWidth = k === 0 ? 2 + 1.6 * flash : 1.1;
      if (k === 0) { ctx.setLineDash([7 * KS, 5 * KS]); ctx.lineDashOffset = -spin * 20 * KS; }
      else ctx.setLineDash([]);
      strokePts(pts);
    }
    ctx.setLineDash([]);
    const base = ringPts(UK, SHIELD, 1);
    ctx.fillStyle = `rgba(0,229,255,${(0.07 + 0.16 * flash).toFixed(3)})`;
    ctx.beginPath(); ctx.moveTo(base[0][0], base[0][1]); for (let j = 1; j < base.length; j++) ctx.lineTo(base[j][0], base[j][1]); ctx.fill();
    ctx.restore();
  }

  function arcPoint(A: Attack, s: number): [number, number, boolean] {
    const v = slerp(A.o, A.e, A.th, s), lift = 1 + A.h * Math.sin(Math.PI * s);
    const p = proj(v[0], v[1], v[2], lift);
    const hidden = p[2] < 0 && Math.hypot(p[0] - CX, p[1] - CY) < R * 0.995;
    return [p[0], p[1], hidden];
  }

  function drawAttack(A: Attack, a: number) {
    // a = seconds since launch
    const F = A.flight, op = proj(A.o[0], A.o[1], A.o[2], 1), ox = op[0], oy = op[1];
    const fadeOut = a > F ? Math.max(0, 1 - (a - F) / 0.9) : 1;
    // origin marker
    if (fadeOut > 0) {
      const q = Math.min(1, a / 0.9);
      ctx.strokeStyle = `rgba(255,107,129,${(0.85 * (1 - q)).toFixed(3)})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(ox, oy, (3 + 16 * q) * KS, 0, 7); ctx.stroke();
      ctx.fillStyle = `rgba(255,107,129,${(0.9 * fadeOut).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(ox, oy, 2.6 * KS, 0, 7); ctx.fill();
    }
    const sh = ease(Math.min(1, a / F));
    const tail = a > F ? Math.min(1, (a - F) / 0.45) : Math.max(0, sh - 0.42);
    // ghost path
    if (fadeOut > 0) {
      ctx.strokeStyle = `rgba(255,107,129,${(0.3 * fadeOut).toFixed(3)})`; ctx.lineWidth = 1.2;
      ctx.beginPath();
      let pen = false;
      for (let s = 0; s <= sh + 1e-6; s += 0.03) {
        const g = arcPoint(A, Math.min(s, sh));
        if (g[2]) { pen = false; continue; }
        if (pen) ctx.lineTo(g[0], g[1]); else ctx.moveTo(g[0], g[1]);
        pen = true;
      }
      ctx.stroke();
    }
    // comet trail
    if (sh > tail) {
      const steps = 22;
      let prev = arcPoint(A, tail);
      ctx.lineCap = "round";
      for (let k = 1; k <= steps; k++) {
        const sk = tail + ((sh - tail) * k) / steps, cur = arcPoint(A, sk);
        if (!cur[2] && !prev[2]) {
          const f = k / steps;
          ctx.strokeStyle = `rgba(255,107,129,${(0.16 * f).toFixed(3)})`; ctx.lineWidth = (10 * f + 2) * KS;
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(cur[0], cur[1]); ctx.stroke();
          ctx.strokeStyle = `rgba(255,${Math.round(107 + 100 * f)},${Math.round(129 + 80 * f)},${(0.95 * f).toFixed(3)})`; ctx.lineWidth = 1.3 + 2.1 * f * KS;
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(cur[0], cur[1]); ctx.stroke();
        }
        prev = cur;
      }
      ctx.lineCap = "butt";
    }
    // head
    if (a < F) {
      const h = arcPoint(A, sh);
      if (!h[2]) {
        const hr = 15 * KS;
        const hg = ctx.createRadialGradient(h[0], h[1], 0, h[0], h[1], hr);
        hg.addColorStop(0, "rgba(255,200,210,.95)"); hg.addColorStop(0.35, "rgba(255,107,129,.55)"); hg.addColorStop(1, "rgba(255,107,129,0)");
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(h[0], h[1], hr, 0, 7); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(h[0], h[1], 2.6 * KS, 0, 7); ctx.fill();
      }
    }
    // impact
    if (a >= F) {
      const age = a - F, E = proj(A.e[0], A.e[1], A.e[2], 1), ex = E[0], ey = E[1];
      const U = proj(UK[0], UK[1], UK[2], 1), dx = ex - U[0], dy = ey - U[1], dl = Math.hypot(dx, dy) || 1;
      const base = Math.atan2(dy / dl, dx / dl) + Math.PI; // sparks bounce back the way the attack came
      if (age < 0.35) {
        const fq = age / 0.35, fr = 22 * KS;
        const fg = ctx.createRadialGradient(ex, ey, 0, ex, ey, fr);
        fg.addColorStop(0, `rgba(220,255,240,${(0.95 * (1 - fq)).toFixed(3)})`); fg.addColorStop(0.4, `rgba(95,224,168,${(0.5 * (1 - fq)).toFixed(3)})`); fg.addColorStop(1, "rgba(95,224,168,0)");
        ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(ex, ey, fr, 0, 7); ctx.fill();
      }
      // shock ring on the globe around the UK
      if (age < 0.8) {
        const wq = age / 0.8;
        ctx.strokeStyle = `rgba(0,229,255,${(0.55 * (1 - wq)).toFixed(3)})`; ctx.lineWidth = 2 * (1 - wq) + 0.5;
        strokePts(ringPts(UK, SHIELD + wq * 7 * D, 1));
      }
      ctx.lineCap = "round";
      for (let j = 0; j < A.sparks.length; j++) {
        const sp = A.sparks[j], life = sp[2];
        if (age > life) continue;
        const ang = base + sp[0], spd = sp[1] * KS, kd = 3.2;
        const dist = (spd * (1 - Math.exp(-kd * age))) / kd, vel = spd * Math.exp(-kd * age);
        const cx = Math.cos(ang), cy = Math.sin(ang);
        const px = ex + cx * dist, py = ey + cy * dist + 12 * KS * age * age;
        const fade = 1 - age / life;
        ctx.strokeStyle = `rgba(95,224,168,${(0.95 * fade).toFixed(3)})`; ctx.lineWidth = sp[3] * KS;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - cx * vel * 0.045, py - cy * vel * 0.045); ctx.stroke();
      }
      ctx.lineCap = "butt";
    }
  }

  /* the targeting reticle: closes in on the attack head as it nears the shield (red),
   * then sits on the impact point and turns green for the block */
  function drawReticle(T: number) {
    const st = status(T);
    if (st.state === "scanning") return;
    const A = ATT[st.attack];
    let x: number, y: number, size: number, rot: number, col: string, alpha: number;
    if (st.state === "found") {
      const u = 1 - st.dt / LOCK; // 0 as the lock starts, 1 at the block
      const a = A.flight - st.dt, h = arcPoint(A, ease(Math.min(1, a / A.flight)));
      if (h[2]) return;
      x = h[0]; y = h[1]; size = 30 - 16 * u * (2 - u); rot = (1 - u) * (Math.PI / 4); col = "255,107,129"; alpha = 0.35 + 0.6 * Math.min(1, u * 2.5);
    } else {
      setView(T);
      const E = proj(A.e[0], A.e[1], A.e[2], 1);
      const q = st.dt / HOLD;
      x = E[0]; y = E[1]; size = 14 + 8 * q; rot = 0; col = "95,224,168"; alpha = 1 - q * q;
    }
    size *= KS;
    const arm = size * 0.42;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.strokeStyle = `rgba(${col},${alpha.toFixed(3)})`; ctx.lineWidth = 1.6; ctx.lineCap = "square";
    ctx.beginPath();
    for (let c = 0; c < 4; c++) {
      const sx = c & 1 ? 1 : -1, sy = c & 2 ? 1 : -1;
      ctx.moveTo(sx * size, sy * (size - arm)); ctx.lineTo(sx * size, sy * size); ctx.lineTo(sx * (size - arm), sy * size);
    }
    ctx.stroke();
    ctx.fillStyle = `rgba(${col},${alpha.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.lineCap = "butt";
  }

  function render(c: CanvasRenderingContext2D, T: number, geo: Geo) {
    ctx = c;
    setView(T);
    ctx.clearRect(0, 0, STAGE_W, STAGE_H);
    drawTickRing(T);
    drawOrbit(T, false);
    drawGlobeBody();
    drawGraticule();
    drawDots(geo);
    const fl = shieldFlash(T);
    drawUK(T, fl, geo);
    drawShield(T, fl);
    const k0 = Math.floor(T / LOOP);
    for (let k = k0 - 1; k <= k0; k++) for (let i = 0; i < N; i++) {
      const a = T - (k * LOOP + ATT[i].off);
      if (a >= 0 && a < ATT[i].flight + 1.0) drawAttack(ATT[i], a);
    }
    drawOrbit(T, true);
    drawReticle(T);
  }

  /* ---------------- left rail: live traffic ---------------- */
  /** Signed seconds from t to the nearest block (negative: the block is still to come). */
  function nearestBlock(t: number) {
    let best = Infinity;
    for (let i = 0; i < N; i++) { const d = mod(t - IMP[i] + LOOP / 2, LOOP) - LOOP / 2; if (Math.abs(d) < Math.abs(best)) best = d; }
    return best;
  }
  const PXS = 30; // waveform scroll, px per second
  function renderTraffic(c: CanvasRenderingContext2D, T: number, w: number, h: number) {
    c.clearRect(0, 0, w, h);
    const mid = h * 0.6;
    c.strokeStyle = "rgba(0,229,255,.08)"; c.lineWidth = 1;
    c.beginPath(); for (let gy = 1; gy < 4; gy++) { const y = Math.round((h * gy) / 4) + 0.5; c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
    const ys: number[] = [], tone: number[] = [];
    for (let x = 0; x <= w; x++) {
      const t = T - (w - x) / PXS;
      const calm = 0.16 * Math.sin((TAU * 23 * t) / LOOP) + 0.1 * Math.sin((TAU * 57 * t) / LOOP + 1.3) + 0.07 * Math.sin((TAU * 131 * t) / LOOP + 0.4);
      const d = nearestBlock(t);
      const u1 = (d + 0.05) / 0.11, u2 = (d - 0.14) / 0.07;
      const spike = Math.exp(-u1 * u1) * 1.55 - Math.exp(-u2 * u2) * 0.55;
      ys.push(mid - (calm + spike) * h * 0.3);
      tone.push(d > -0.45 && d <= 0.06 ? 1 : d > 0.06 && d < 0.9 ? 2 : 0); // 1 attack, 2 blocked
    }
    const COLS = ["0,229,255", "255,107,129", "95,224,168"];
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < 3; k++) {
      c.beginPath();
      let pen = false;
      for (let x = 0; x < w; x++) {
        if (tone[x] !== k) { pen = false; continue; }
        if (!pen) { c.moveTo(x, ys[x]); pen = true; }
        c.lineTo(x + 1, ys[x + 1]);
      }
      c.strokeStyle = pass === 0 ? `rgba(${COLS[k]},.18)` : `rgba(${COLS[k]},.95)`;
      c.lineWidth = pass === 0 ? 4.5 : 1.4; c.lineJoin = "round";
      c.stroke();
    }
    // the write head at the right edge
    const g = c.createLinearGradient(w - 18, 0, w, 0);
    g.addColorStop(0, "rgba(0,229,255,0)"); g.addColorStop(1, "rgba(0,229,255,.16)");
    c.fillStyle = g; c.fillRect(w - 18, 0, 18, h);
  }

  /* ---------------- left rail: deep scan ---------------- */
  const COLS_N = 12, ROWS_N = 4, CELLS = COLS_N * ROWS_N, SCAN_RATE = 12; // cells per second; 240 a loop, a whole number of sweeps
  function renderScan(c: CanvasRenderingContext2D, T: number, w: number, h: number) {
    c.clearRect(0, 0, w, h);
    const gap = 2, cw = (w - gap * (COLS_N - 1)) / COLS_N, chh = (h - gap * (ROWS_N - 1)) / ROWS_N;
    const head = Math.floor(mod(T, LOOP) * SCAN_RATE) % CELLS;
    const st = status(T);
    const hot = st.attack >= 0 ? (st.attack * 7 + 5) % CELLS : -1;
    for (let n = 0; n < CELLS; n++) {
      const col = n % COLS_N, row = Math.floor(n / COLS_N);
      const x = col * (cw + gap), y = row * (chh + gap);
      const behind = mod(head - n, CELLS);
      let fill: string;
      if (n === hot && st.state === "found") {
        const blink = 0.55 + 0.45 * Math.sin(T * 40);
        fill = `rgba(255,107,129,${blink.toFixed(3)})`;
      } else if (n === hot && st.state === "cleared") {
        fill = `rgba(95,224,168,${(1 - 0.5 * (st.dt / HOLD)).toFixed(3)})`;
      } else {
        const a = 0.16 + 0.6 * Math.exp(-behind / 3.5);
        fill = behind === 0 ? "rgba(200,250,255,.95)" : `rgba(0,229,255,${a.toFixed(3)})`;
      }
      c.fillStyle = fill;
      c.fillRect(x, y, cw, chh);
    }
  }

  return { attacks: ATT, stillT: ATT[1].off + ATT[1].flight + 0.16, impactsUpTo, lastTypes, hitsBetween, status, bars, render, renderTraffic, renderScan };
}
