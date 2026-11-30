// "Башня-жарилка": timeline. Every shot is timed to the voice (cues.ts); cameras are keyframed in shot-local seconds:
// smootherstep glides between keys, hard cuts where a key says cut, and a slow push-in creep on every hold.
import { CUE } from "./cues";
export const FPS = 30;
export const D0 = 0; // ground level (build.ts reads it)
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const smoother = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const C = CUE;
const fr = (s: number) => Math.round(s * FPS);
export const TOTAL = fr(C.end) + 8;

// ---------------- world anchors ----------------
export const CAR: V3 = [4, 0, 37.6];         // parked Jaguar (centre of its footprint)
export const SPOT: V3 = [4.6, 0, 38.2];       // where the reflected sunlight lands
export const FACADE: V3 = [0, 46, 13];       // centre of the concave south face
export const PARK: V3 = [420, 0, 0];         // explanation park
export const PAN: V3 = [CAR[0] - 2.6, 0.15, 33.4]; // frying pan on the north pavement
export const VEGAS: V3 = [-420, 0, 0];       // the pool deck centre
export const VSPOT: V3 = [-420 + 2, 0, 6];   // Vegas hot spot (a lounger)

// ---------------- shots ----------------
export type Light = "day" | "grey" | "golden";
export type Key = { t: number; p: V3; l: V3; fov?: number; roll?: number; cut?: boolean };
export type Shot = { id: number; a: number; b: number; light: Light; set: "london" | "park" | "vegas"; keys: (d: number) => Key[]; creep?: number };
const S = [C.s0 - 0.05, C.s1, C.s2, C.s3, C.s4, C.s5, C.s6, C.s7, C.s8, C.s9, C.s10, C.s11, C.s12, C.s13, C.end + 8 / FPS];
const T = (i: number) => fr(i === 0 ? 0 : S[i] - 2 / FPS); // shots start ~2 f before their first word
const cx = CAR[0], cz = CAR[2];
const at = (cue: number, shotStart: number) => cue - shotStart; // cue in shot-local seconds

export const SHOTS: Shot[] = [
  // 1 hook: tight on the melting wing mirror, pull back and tilt up to the blazing tower
  { id: 1, a: T(0), b: T(1), light: "day", set: "london", keys: (d) => [
    { t: 0, p: [cx + 3.3, 1.25, cz + 2.4], l: [cx + 1.55, 1.05, cz + 0.95], fov: 34 },
    { t: at(C.rasplavil, S[0]) - 0.2, p: [cx + 3.6, 1.35, cz + 2.9], l: [cx + 1.5, 1.0, cz + 0.9], fov: 36 },
    { t: d - 0.2, p: [cx + 9, 1.4, cz + 10], l: [0, 30, 14], fov: 50, roll: -0.07 },
  ] },
  // 2 London establishing: aerial glide past the tower, tilt to its wide top on "шире"
  { id: 2, a: T(1), b: T(2), light: "day", set: "london", keys: (d) => [
    { t: 0, p: [-95, 62, 150], l: [0, 40, 10], fov: 42 },
    { t: at(C.shire, S[1]) - 0.4, p: [-40, 52, 120], l: [0, 52, 8], fov: 40 },
    { t: d, p: [-18, 44, 96], l: [0, 78, 6], fov: 46, roll: 0.05 },
  ] },
  // 3 Martin parks under it and walks off
  { id: 3, a: T(2), b: T(3), light: "day", set: "london", keys: (d) => [
    { t: 0, p: [cx - 14, 1.5, cz + 9.5], l: [cx - 2, 2.6, cz], fov: 44 },
    { t: 1.6, p: [cx - 10, 1.6, cz + 8.5], l: [cx + 1, 3.0, cz - 1], fov: 44 },
    { t: d, p: [cx - 7, 1.4, cz + 8], l: [cx + 3, 6, cz - 4], fov: 46, roll: 0.04 },
  ] },
  // 4 an hour later: Martin with coffee, then close-ups mirror / badge / side panel
  { id: 4, a: T(3), b: T(4), light: "day", set: "london", keys: () => {
    const s = S[3];
    return [
      { t: 0, p: [cx + 12, 1.5, cz + 6], l: [cx + 3, 1.4, cz], fov: 40 },
      { t: at(C.zerkalo, s) - 0.3, p: [cx + 10, 1.5, cz + 5.4], l: [cx + 3, 1.3, cz], fov: 38 },
      { t: at(C.zerkalo, s) - 0.07, cut: true, p: [cx + 2.9, 1.3, cz + 2.2], l: [cx + 1.5, 1.0, cz + 0.95], fov: 32 },
      { t: at(C.znachok, s) - 0.37, p: [cx + 2.75, 1.25, cz + 2.0], l: [cx + 1.5, 0.98, cz + 0.95], fov: 30 },
      { t: at(C.znachok, s) - 0.07, cut: true, p: [cx + 4.4, 0.95, cz + 0.9], l: [cx + 2.35, 0.72, cz], fov: 30, roll: 0.05 },
      { t: at(C.bok, s) - 0.37, p: [cx + 4.2, 0.95, cz + 0.75], l: [cx + 2.35, 0.72, cz], fov: 28, roll: 0.06 },
      { t: at(C.bok, s) - 0.07, cut: true, p: [cx - 0.5, 0.95, cz + 4.6], l: [cx, 0.62, cz + 0.9], fov: 40 },
      { t: S[4] - s, p: [cx - 0.2, 0.9, cz + 3.8], l: [cx, 0.6, cz + 0.9], fov: 37, roll: -0.04 },
    ];
  } },
  // 5 journalists swarm the car
  { id: 5, a: T(4), b: T(5), light: "day", set: "london", keys: (d) => [
    { t: 0, p: [cx - 3, 3.6, cz + 13], l: [cx + 0.5, 1.2, cz + 1], fov: 44 },
    { t: d, p: [cx - 1.8, 2.8, cz + 10], l: [cx + 0.5, 1.3, cz + 1], fov: 40, roll: -0.04 },
  ] },
  // 6 frying pan on the pavement, egg fries
  { id: 6, a: T(5), b: T(6), light: "day", set: "london", keys: (d) => [
    { t: 0, p: [PAN[0] + 1.3, 0.75, PAN[2] + 1.9], l: [PAN[0], 0.35, PAN[2] - 0.2], fov: 40 },
    { t: d, p: [PAN[0] + 1.0, 0.95, PAN[2] + 1.5], l: [PAN[0], 0.2, PAN[2]], fov: 34, roll: 0.05 },
  ] },
  // 7 "Рация" -> "Жарилка": low angle, a passer-by holds up a walkie-talkie against the tower, whip in on the glare
  { id: 7, a: T(6), b: T(7), light: "day", set: "london", keys: (d) => {
    const z = at(C.zharilkoy, S[6]);
    return [
      { t: 0, p: [-9, 1.2, 50], l: [-2, 20, 14], fov: 52 },
      { t: z - 0.5, p: [-8.5, 1.3, 48.5], l: [-2, 21, 14], fov: 50 },
      { t: z - 0.1, p: [-5, 6, 40], l: [0, 34, 14], fov: 34, roll: -0.08 },
      { t: d, p: [-4.6, 6.4, 39.2], l: [0, 34, 14], fov: 32, roll: -0.08 },
    ];
  } },
  // 8 fortunately: grey London, umbrellas (crossfades into 9 with the same camera)
  { id: 8, a: T(7), b: T(8), light: "grey", set: "london", keys: (d) => [
    { t: 0, p: [-14, 2.2, 47], l: [-2, 7, 20], fov: 48 },
    { t: d + 2.6, p: [-12.6, 2.4, 45.4], l: [-2, 8, 20], fov: 46 },
  ] },
  // 9 unfortunately: same frame, sun out
  { id: 9, a: T(8), b: T(9), light: "day", set: "london", keys: (d) => [
    { t: -(S[8] - S[7]), p: [-14, 2.2, 47], l: [-2, 7, 20], fov: 48 },
    { t: d, p: [-12.6, 2.4, 45.4], l: [-2, 8, 20], fov: 46 },
  ] },
  // 10 "you see": high diagram angle, rays from the whole curved face converge on the car
  { id: 10, a: T(9), b: T(10), light: "day", set: "london", keys: (d) => [
    { t: 0, p: [58, 70, 82], l: [2, 22, 26], fov: 44 },
    { t: d, p: [50, 62, 76], l: [2, 20, 27], fov: 42, roll: 0.03 },
  ] },
  // 11 the kid with the magnifying glass in the park, then the leaf close-up and smoke
  { id: 11, a: T(10), b: T(11), light: "day", set: "park", keys: () => {
    const s = S[10], k = at(C.tochku, s);
    return [
      { t: 0, p: [PARK[0] + 3.4, 1.1, PARK[2] + 4.2], l: [PARK[0], 0.8, PARK[2]], fov: 40 },
      { t: k - 1.2, p: [PARK[0] + 2.8, 1.0, PARK[2] + 3.5], l: [PARK[0], 0.75, PARK[2]], fov: 38 },
      { t: k - 0.07, cut: true, p: [PARK[0] + 0.85, 0.42, PARK[2] + 1.35], l: [PARK[0] + 0.35, 0.02, PARK[2] + 0.45], fov: 34 },
      { t: S[11] - s, p: [PARK[0] + 0.75, 0.48, PARK[2] + 1.2], l: [PARK[0] + 0.35, 0.05, PARK[2] + 0.45], fov: 30, roll: 0.04 },
    ];
  } },
  // 12 the tower gathers the sun from its whole face: glide down along the rays onto the car
  { id: 12, a: T(11), b: T(12), light: "day", set: "london", keys: (d) => [
    { t: 0, p: [-22, 34, 62], l: [0, 36, 14], fov: 46 },
    { t: d * 0.55, p: [-14, 12, 56], l: [cx, 3, cz], fov: 44 },
    { t: d, p: [-6, 3.2, 50], l: [cx, 0.8, cz], fov: 40, roll: 0.04 },
  ] },
  // 13 the developer pays; the tower gets its sun visor
  { id: 13, a: T(12), b: T(13), light: "day", set: "london", keys: () => {
    const s = S[12], k = at(C.kozyrek, s) - 1.1;
    return [
      { t: 0, p: [cx - 8, 1.5, cz + 6.5], l: [cx - 8, 1.6, cz + 0.5], fov: 36 },
      { t: k - 0.07, p: [cx - 8.2, 1.5, cz + 5.9], l: [cx - 8, 1.6, cz + 0.5], fov: 34 },
      { t: k, cut: true, p: [30, 20, 96], l: [0, 46, 10], fov: 40 },
      { t: S[13] - s, p: [26, 24, 88], l: [0, 48, 10], fov: 38, roll: -0.03 },
    ];
  } },
  // 14 Las Vegas: curved hotel, pool, roasting tourists
  { id: 14, a: T(13), b: TOTAL, light: "golden", set: "vegas", keys: (d) => {
    const v = at(C.vegas, S[13]);
    return [
      { t: 0, p: [VEGAS[0] + 30, 26, VEGAS[2] + 46], l: [VEGAS[0], 34, VEGAS[2] - 26], fov: 44 },
      { t: v + 0.3, p: [VEGAS[0] + 14, 5, VEGAS[2] + 22], l: [VSPOT[0], 2, VSPOT[2]], fov: 42 },
      { t: d, p: [VSPOT[0] + 3.6, 1.6, VSPOT[2] + 5.2], l: [VSPOT[0], 0.8, VSPOT[2]], fov: 40, roll: 0.05 },
    ];
  } },
];
export const FLASH_AT = SHOTS[1].a;
export const XFADE: Record<number, number> = { 9: 10, 11: 8, 12: 8, 14: 10 }; // shot id -> crossfade frames into it

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** shots to draw at frame f with opacity: the base shot, plus the incoming shot on top during a crossfade */
export const layersAt = (f: number) => {
  const s = shotAt(f), out = [{ id: s.id, alpha: 1 }];
  const nx = SHOTS[s.id];
  if (nx && XFADE[nx.id] && f >= nx.a - XFADE[nx.id]) out.push({ id: nx.id, alpha: smooth((f - (nx.a - XFADE[nx.id])) / XFADE[nx.id]) });
  return out;
};

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], d = (s.b - s.a) / FPS, t = (f - s.a) / FPS, K = s.keys(d);
  let i = 0;
  while (i < K.length - 1 && t >= K[i + 1].t) i++;
  const a = K[i], b = K[i + 1];
  let u = 0;
  if (b && !b.cut) u = smoother((t - a.t) / Math.max(1e-3, b.t - a.t));
  const B = b && !b.cut ? b : a;
  const fovA = a.fov ?? 40, fovB = B.fov ?? 40;
  // creep: during the last hold of a cut segment the lens keeps pushing in ~0.25 %/f
  const hold = b && b.cut ? Math.max(0, t - a.t) : 0;
  return { pos: lerp3(a.p, B.p, u), look: lerp3(a.l, B.l, u), fov: lerp(fovA, fovB, u) * (1 - 0.0025 * FPS * hold * 0.5), roll: lerp(a.roll ?? 0, B.roll ?? 0, u) };
};
/** impact kicks: frame -> strength (flip sign every frame, decaying over 7 f) */
export const KICKS: [number, number][] = [
  [fr(C.rasplavil), 0.5], [fr(C.zerkalo), 0.35], [fr(C.zharilkoy), 0.7], [fr(C.yaichnitsu), 0.4], [fr(C.dymitsya), 0.3], [fr(C.bassein), 0.6],
];
export const kickAt = (f: number) => {
  let k = 0;
  for (const [f0, s] of KICKS) { const n = f - f0; if (n >= 0 && n < 7) k += s * (n % 2 ? -1 : 1) * (1 - n / 7); }
  return k;
};
/** lens blur per shot: cInf px at 1080 wide (0 = sharp); focus distance comes from the camera look point */
export const DOF: Record<number, number> = { 1: 14, 2: 0, 3: 8, 4: 13, 5: 9, 6: 15, 7: 6, 8: 4, 9: 4, 10: 0, 11: 13, 12: 4, 13: 10, 14: 6 };
