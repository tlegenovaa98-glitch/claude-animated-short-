// "Башня-жарилка" world: three sets in one scene (London street under the curved tower, a park, a Las Vegas pool),
// posed per frame from story.ts. Look stack from the bridge short: two-tone world materials, painted canvas textures,
// lit character cards, ink pass, lens blur, bloom on HDR emissives only (the glare, rays, flashes).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Batch, boxGeo, V, lam, quad } from "./build";
import { ctex, rep, grassHD, cloudHD } from "./paint";
import { Pen, bodyFront, fxBurst, fxPuff, fxContact, Outfit, FrontOpts, KID, Expr, mix } from "./toon";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx } from "./actors";
import { FPS, SHOTS, C, CAR, SPOT, FACADE, PARK, VEGAS, VSPOT, PAN, camAt, kickAt, smooth, clamp01, easeOut, V3, Light } from "./story";

// ---------------- painted textures ----------------
/** one office bay (3 m) x one floor (3.5 m): wall, tall window with white frame, sill */
const bayTex = (wall: string, glass: string) => ctex(`bay${wall}${glass}`, 192, 224, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 192, 224);
  g.fillStyle = "rgba(0,0,0,.06)"; for (let y = 0; y < 224; y += 14) g.fillRect(0, y, 192, 2);
  g.fillStyle = "#f4efe4"; g.fillRect(40, 34, 112, 150);
  const gr = g.createLinearGradient(0, 42, 0, 176); gr.addColorStop(0, mix(glass, "#ffffff", 0.35)); gr.addColorStop(1, glass);
  g.fillStyle = gr; g.fillRect(48, 42, 96, 134);
  g.fillStyle = "#f4efe4"; g.fillRect(93, 42, 6, 134); g.fillRect(48, 100, 96, 6);
  g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.moveTo(56, 170); g.lineTo(84, 50); g.lineTo(92, 50); g.lineTo(64, 170); g.fill();
  g.fillStyle = "#e6dccb"; g.fillRect(34, 184, 124, 10);
  g.fillStyle = "rgba(40,30,40,.5)"; g.fillRect(34, 193, 124, 2);
});
/** ground-floor shopfront (6 m wide, 4 m high): dark glass, coloured fascia */
const shopTex = (fascia: string) => ctex(`shop${fascia}`, 384, 256, (g) => {
  g.fillStyle = "#e9e1d2"; g.fillRect(0, 0, 384, 256);
  g.fillStyle = fascia; g.fillRect(0, 20, 384, 44);
  g.fillStyle = "rgba(40,30,40,.8)"; g.fillRect(0, 62, 384, 3);
  const gr = g.createLinearGradient(0, 80, 0, 240); gr.addColorStop(0, "#5d7ba6"); gr.addColorStop(1, "#2c3a5a");
  g.fillStyle = gr; g.fillRect(20, 80, 250, 160); g.fillRect(296, 80, 70, 176);
  g.fillStyle = "#f4efe4"; g.fillRect(140, 80, 6, 160);
  g.fillStyle = "rgba(255,255,255,.25)"; g.beginPath(); g.moveTo(40, 230); g.lineTo(90, 90); g.lineTo(104, 90); g.lineTo(54, 230); g.fill();
});
/** curved tower glass: 4 panes (1.5 m) x 4 floors (3.6 m) per tile = 6 x 14.4 m, sky reflection + floor slabs */
const towerGlass = (warm = false) => ctex(`tglass${warm}`, 512, 1229, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 1229);
  if (warm) { gr.addColorStop(0, "#ffd9a0"); gr.addColorStop(1, "#d99a6a"); } else { gr.addColorStop(0, "#a9d2f0"); gr.addColorStop(1, "#6a9bd0"); }
  g.fillStyle = gr; g.fillRect(0, 0, 512, 1229);
  for (let fl = 0; fl < 4; fl++) for (let c = 0; c < 4; c++) {
    g.fillStyle = `rgba(${warm ? "255,240,210" : "235,245,255"},${(0.05 + 0.2 * r()).toFixed(2)})`; g.fillRect(c * 128 + 4, fl * 307 + 40, 120, 263);
  }
  g.fillStyle = "rgba(255,255,255,.28)";
  for (let k = 0; k < 3; k++) { const x = r() * 512; g.beginPath(); g.moveTo(x, 1229); g.lineTo(x + 160, 0); g.lineTo(x + 230, 0); g.lineTo(x + 70, 1229); g.fill(); }
  g.fillStyle = warm ? "#c98d62" : "#4d6f9c"; for (let c = 0; c <= 4; c++) g.fillRect(c * 128 - 4, 0, 8, 1229);
  g.fillStyle = warm ? "#f6e3c4" : "#dfe6ee"; for (let fl = 0; fl < 4; fl++) g.fillRect(0, fl * 307, 512, 40);
  g.fillStyle = "rgba(40,30,40,.55)"; for (let fl = 0; fl < 4; fl++) g.fillRect(0, fl * 307 + 40, 512, 3);
});
const sideTex = () => ctex("tside", 256, 512, (g) => {
  g.fillStyle = "#3f5f8c"; g.fillRect(0, 0, 256, 512);
  g.fillStyle = "#e9e2d4"; g.fillRect(0, 0, 70, 512); g.fillRect(128, 0, 70, 512);
  g.fillStyle = "rgba(40,30,40,.45)"; g.fillRect(68, 0, 3, 512); g.fillRect(196, 0, 3, 512);
});
const asphalt = () => ctex("asphalt", 512, 512, (g, r) => {
  g.fillStyle = "#575a63"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.07)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
});
const slabs = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = "#9b958c"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = mix(base, r() < 0.5 ? "#ffffff" : "#8a8478", r() * 0.12); g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
  }
});
const busTex = () => ctex("bus", 1024, 420, (g) => {
  g.fillStyle = "#d42a2a"; g.fillRect(0, 0, 1024, 420);
  for (const y of [40, 230]) for (let x = 20; x < 1000; x += 122) { g.fillStyle = "#2c3a5a"; g.fillRect(x, y, 108, 110); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(x + 10, y + 8, 18, 94); }
  g.fillStyle = "#f2e6c9"; g.fillRect(0, 175, 1024, 26);
  g.fillStyle = "rgba(40,30,40,.6)"; g.fillRect(0, 200, 1024, 3);
});
const phoneTex = () => ctex("phone", 128, 256, (g) => {
  g.fillStyle = "#cf2a2a"; g.fillRect(0, 0, 128, 256);
  g.fillStyle = "#f6f0d8"; g.fillRect(16, 10, 96, 22);
  for (let y = 0; y < 6; y++) for (let x = 0; x < 3; x++) { g.fillStyle = "#3d4f72"; g.fillRect(20 + x * 30, 44 + y * 30, 24, 24); }
});
const leafTex = (burn: number) => (p: Pen) => {
  p.poly([[60, 150], [120, 40], [200, 30], [250, 80], [230, 160], [150, 200], [80, 190]], mix("#5fae3c", "#5a3a20", burn), 7);
  p.stroke([[70, 180], [230, 60]], 5, mix("#3e7d2a", "#2a1a10", burn));
  if (burn > 0.2) p.ell(170, 110, 26 * burn, 20 * burn, "#1c1410", 0);
};
const discTex = () => ctex("glowDisc", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.75)"); gr.addColorStop(0.7, "rgba(255,255,255,.2)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const halo = (col: THREE.Color) => {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  m.layers.set(NOINK); m.renderOrder = 6; return m;
};

// ---------------- tower geometry ----------------
const TH = 92, hw = (v: number) => 17 + 7 * v ** 1.6, zf = (v: number) => 10 + 10 * v ** 1.6, ZB = -14, CONC = 4.5;
export const facadePt = (u: number, v: number): V3 => [u * hw(v), v * TH, zf(v) - CONC * (1 - u * u)];
const grid = (nu: number, nv: number, P: (u: number, v: number) => V3, UV: (u: number, v: number) => [number, number]) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; pos.push(...P(u, v)); uv.push(...UV(u, v)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = b + nu + 1, d = a + nu + 1;
    idx.push(a, b, c, a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};

// ---------------- sight lines: drop blocks that stand between any camera and what it looks at ----------------
type Seg = { o: THREE.Vector3; e: THREE.Vector3 };
const SIGHT: Seg[] = [];
for (const s of SHOTS) for (const k of s.keys((s.b - s.a) / FPS)) {
  const o = V(...k.p), l = V(...k.l);
  SIGHT.push({ o, e: o.clone().lerp(l, 0.85) });
}
const blocked = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
  for (const { o, e } of SIGHT) {
    let t0 = 0, t1 = 1;
    const d = [e.x - o.x, e.y - o.y, e.z - o.z], O = [o.x, o.y, o.z], lo = [x0 - 1, y0 - 1, z0 - 1], hi = [x1 + 1, y1 + 1, z1 + 1];
    let hit = true;
    for (let k = 0; k < 3 && hit; k++) {
      if (Math.abs(d[k]) < 1e-9) { if (O[k] < lo[k] || O[k] > hi[k]) hit = false; continue; }
      let a = (lo[k] - O[k]) / d[k], b = (hi[k] - O[k]) / d[k];
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      if (t0 > t1) hit = false;
    }
    if (hit) return true;
  }
  return false;
};

const WALLS = ["#d9c7a8", "#c98a6a", "#e6dcc8", "#b9a38a", "#d2b48c", "#cfc6b8"];
const GLASSES = ["#5d7ba6", "#4f6f99", "#6a86b0"];
const FASCIA = ["#2f5f6a", "#8c3b4a", "#2f6a43", "#3f4f7a", "#b5653f"];
/** flat-roofed City office block: shopfront ground floor, repeated window bays, parapet cornice */
const block = (b: Batch, x0: number, x1: number, z0: number, z1: number, h: number, si: number) => {
  if (blocked(x0, x1, 0, h, z0, z1)) return;
  const bay = lam(`bay${si % 6}_${si % 3}`, () => ({ map: bayTex(WALLS[si % 6], GLASSES[si % 3]) }));
  const shop = lam(`shop${si % 5}`, () => ({ map: shopTex(FASCIA[si % 5]) }));
  const roof = lam("roofFlat", () => ({ color: "#8f8a86" })), trim = lam("trimStone", () => ({ color: "#efe3c8" }));
  const y0 = 0.15, g = 4.2;
  const faces: [THREE.Vector3, THREE.Vector3, number][] = [
    [V(x0, 0, z1), V(x1, 0, z1), x1 - x0], [V(x1, 0, z0), V(x0, 0, z0), x1 - x0], [V(x0, 0, z0), V(x0, 0, z1), z1 - z0], [V(x1, 0, z1), V(x1, 0, z0), z1 - z0],
  ];
  for (const [a, c, w] of faces) {
    const A = (y: number) => V(a.x, y, a.z), Cc = (y: number) => V(c.x, y, c.z);
    b.add(quad(A(y0), Cc(y0), Cc(g), A(g), w / 6, 1), shop);
    b.add(quad(A(g), Cc(g), Cc(h), A(h), w / 3, (h - g) / 3.5), bay);
  }
  b.add(quad(V(x0, h, z1), V(x1, h, z1), V(x1, h, z0), V(x0, h, z0)), roof);
  b.add(boxGeo(V(x0 - 0.25, h - 0.1, z0 - 0.25), V(x1 + 0.25, h + 0.7, z1 + 0.25)), trim);
  b.add(boxGeo(V(x0 - 0.12, g - 0.2, z0 - 0.12), V(x1 + 0.12, g + 0.15, z1 + 0.12)), trim);
};

// ---------------- the Jaguar ----------------
class Car {
  g = new THREE.Group(); mirror: THREE.Mesh; mirror0: Float32Array; panel: THREE.Mesh; panel0: Float32Array; drip: THREE.Mesh; wheels: THREE.Mesh[] = [];
  constructor(parent: THREE.Object3D) {
    const paint = twoTone(new THREE.MeshPhongMaterial({ color: "#1f6a45", specular: "#5a7a6a", shininess: 40 }));
    const chrome = twoTone(new THREE.MeshPhongMaterial({ color: "#c9ced6", specular: "#ffffff", shininess: 90 }));
    const glass = twoTone(new THREE.MeshPhongMaterial({ color: "#2a3b5a", specular: "#aabbdd", shininess: 80 }));
    const tyre = twoTone(new THREE.MeshLambertMaterial({ color: "#2b2b33" }));
    const lamp = new THREE.MeshBasicMaterial({ color: "#fff8e0" });
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; this.g.add(o); return o; };
    add(new RoundedBoxGeometry(5.1, 0.72, 1.9, 4, 0.26), paint, 0, 0.72, 0);
    add(new RoundedBoxGeometry(2.7, 0.62, 1.7, 4, 0.24), glass, -0.35, 1.3, 0);
    add(new RoundedBoxGeometry(2.4, 0.12, 1.66, 3, 0.05), paint, -0.35, 1.63, 0);
    add(new RoundedBoxGeometry(0.12, 0.34, 1.0, 2, 0.04), chrome, 2.53, 0.68, 0);
    for (const z of [-0.62, 0.62]) add(new THREE.BoxGeometry(0.1, 0.16, 0.34), lamp, 2.52, 0.86, z);
    for (const z of [-0.7, 0.7]) add(new THREE.BoxGeometry(0.1, 0.14, 0.3), new THREE.MeshBasicMaterial({ color: "#d0302a" }), -2.53, 0.86, z);
    for (const x of [-1.6, 1.6]) for (const z of [-0.88, 0.88]) {
      const w = add(new THREE.CylinderGeometry(0.37, 0.37, 0.26, 20).rotateX(Math.PI / 2), tyre, x, 0.37, z);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 12).rotateX(Math.PI / 2), chrome); w.add(hub);
      this.wheels.push(w);
    }
    add(new THREE.SphereGeometry(0.07, 12, 8), chrome, 2.6, 0.72, 0); // leaper badge on the grille
    this.drip = add(new THREE.CapsuleGeometry(0.035, 0.1, 4, 8), chrome, 2.62, 0.62, 0);
    // wing mirror on the street side (+z): long axis outward, segmented so it can melt
    const mg = new THREE.BoxGeometry(0.16, 0.16, 0.28, 4, 6, 8); mg.translate(0, 0, 0.14);
    this.mirror = add(mg, paint, 1.05, 1.12, 0.86); this.mirror0 = (mg.attributes.position.array as Float32Array).slice();
    // a skin over the street-side door panels that wrinkles like plasticine
    const pg = new THREE.PlaneGeometry(4.3, 0.56, 80, 10);
    this.panel = add(pg, paint, -0.05, 0.7, 0.962); this.panel0 = (pg.attributes.position.array as Float32Array).slice();
    this.g.position.set(...CAR);
    parent.add(this.g);
  }
  pose(m: number, t: number, dx: number) {
    this.g.position.x = CAR[0] + dx;
    for (const w of this.wheels) w.rotation.z = -dx / 0.37;
    const P = this.mirror.geometry.attributes.position, A = P.array as Float32Array;
    for (let i = 0; i < P.count; i++) {
      const x = this.mirror0[i * 3], y = this.mirror0[i * 3 + 1], z = this.mirror0[i * 3 + 2], o = z / 0.28;
      A[i * 3] = x * (1 + 0.2 * m * o); A[i * 3 + 2] = z * (1 - 0.25 * m * o);
      A[i * 3 + 1] = y - m * (0.32 * o * o + (y < 0 ? 0.18 * o * (1 + 0.1 * Math.sin(t * 2 + x * 30)) : 0));
    }
    P.needsUpdate = true; this.mirror.geometry.computeVertexNormals();
    const Q = this.panel.geometry.attributes.position, B = Q.array as Float32Array;
    for (let i = 0; i < Q.count; i++) {
      const x = this.panel0[i * 3], y = this.panel0[i * 3 + 1], env = Math.sin(((x + 2.15) / 4.3) * Math.PI) * clamp01(0.6 - y + 0.2);
      B[i * 3 + 2] = m * env * 0.09 * (Math.sin(x * 9 + Math.sin(y * 11) * 2.2) + 0.6 * Math.sin(x * 23 + y * 7));
      B[i * 3 + 1] = y - m * env * 0.06 * (0.28 - y) * 4;
    }
    Q.needsUpdate = true; this.panel.geometry.computeVertexNormals();
    this.drip.scale.set(1, 0.2 + 3.2 * m, 1); this.drip.position.y = 0.66 - 0.07 * (0.2 + 3.2 * m);
    this.drip.visible = m > 0.05;
  }
}

// ---------------- the cast ----------------
const MARTIN: Outfit = { jacket: "#3d4f7a", pants: "#2e3344", boots: "#3a2a20", hat: "hair", hair: "#6a4a30", tie: "#c8323a" };
const DEV: Outfit = { jacket: "#34343f", pants: "#2a2a33", boots: "#1e1e24", hat: "hair", hair: "#a8a8a8", tie: "#e2b43c", moustache: "#8a8a8a", build: "stout", skin: "#f5c9a0" };
const REPORTERS: Outfit[] = [
  { jacket: "#b5653f", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#2a201a", skin: "#ecd0b6" },
  { jacket: "#2f5f6a", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#e2453c", skin: "#c99067" },
  { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#d9a441", dress: "#7b5ac9", skin: "#ffe2c2" },
  { jacket: "#d9a441", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#5a3b2a", skin: "#f5c9a0", moustache: "#5a3b2a" },
  { jacket: "#5d7a3a", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#1e1a1a", skin: "#c99067" },
  { jacket: "#8c3b4a", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#3f6fb5", skin: "#ffe2c2" },
];
const LONDONERS: Outfit[] = [
  { jacket: "#5a6070", pants: "#2e3344", boots: "#3a2a20", hat: "hair", hair: "#3a2a20" },
  { jacket: "#8c3b4a", pants: "#2e3344", boots: "#3a2a20", hat: "hair", hair: "#d9a441", dress: "#8c3b4a", skin: "#f5c9a0" },
  { jacket: "#3f6fb5", pants: "#2e3344", boots: "#3a2a20", hat: "cap", cap: "#2f5f6a", skin: "#c99067" },
  { jacket: "#c08a3e", pants: "#2e3344", boots: "#3a2a20", hat: "hair", hair: "#5a3b2a", skin: "#ecd0b6" },
  { jacket: "#2f6a43", pants: "#2e3344", boots: "#3a2a20", hat: "hair", hair: "#9a9a9a", moustache: "#9a9a9a" },
];
const TOURISTS: Outfit[] = [
  { jacket: "#ff7a59", pants: "#f2e6c9", boots: "#f4f1ea", hat: "hair", hair: "#d9a441", shades: true, skin: "#ffd0b0" },
  { jacket: "#3ec1c9", pants: "#f2e6c9", boots: "#f4f1ea", hat: "hair", hair: "#3a2a20", shades: true, skin: "#c99067" },
  { jacket: "#f7c948", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#e8e0d0", shades: true, skin: "#f5c9a0", build: "stout", moustache: "#e8e0d0" },
  { jacket: "#e05a8c", pants: "#f2e6c9", boots: "#f4f1ea", hat: "hair", hair: "#5a3b2a", dress: "#e05a8c", shades: true, skin: "#ecd0b6" },
  { jacket: "#6ac46a", pants: "#f2e6c9", boots: "#f4f1ea", hat: "cap", cap: "#ff7a59", shades: true, skin: "#ffe2c2" },
];

type Person = { o: Outfit; seed: number; x: number; y: number; z: number; fo: FrontOpts; scale?: number };
type FxP = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; soft?: boolean; rot?: number };
const SU = 0.00216; // metres per design unit (1000 units = 2.16 m)
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 30) => Math.round(v * n) / n;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (f: number, seed: number) => {
  let s = Math.round(-60 * hh(seed, 9));
  for (let n = 0; s <= f && n < 300; n++) { const k = f - s; if (k >= 0 && k < 4) return LID[k]; s += Math.round(15 + 54 * hh(seed * 31 + n, 13)); }
  return 0;
};
// shortcut: card canvases sized for the 720x1280 render; double them for a 1440x2560 final
const tier = (d: number): [number, number, number] => (d < 3.2 ? [900, 1500, 1.5] : d < 6.5 ? [540, 900, 0.9] : d < 16 ? [240, 400, 0.4] : [120, 200, 0.2]);
const L = (cue: number) => cue - 2 / FPS; // reactions land ~2 f before their word

// ---------------- world ----------------
export class World {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = []; private blobs: Fx[] = [];
  private hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1); private sun = new THREE.DirectionalLight("#fff0d6", 2.6);
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 420);
  private clouds: THREE.Mesh[] = []; private cloudMaps: Record<Light, THREE.Texture[]>;
  private car: Car; private bus = new THREE.Group(); private louvres: THREE.Mesh[] = [];
  private blaze: THREE.Sprite; private spotGlow: THREE.Sprite; private carGlow: THREE.Sprite; private vBlaze: THREE.Sprite; private vGlow: THREE.Sprite; private leafDot: THREE.Sprite;
  private beam: THREE.Mesh; private vBeam: THREE.Mesh; private lensBeam: THREE.Mesh; private beamMat: THREE.ShaderMaterial;
  private rays: THREE.Mesh[] = []; private rain: THREE.InstancedMesh; private pan = new THREE.Group();
  private sunCache = new Map<number, THREE.Vector3>();

  constructor() {
    const R = this.root;
    // ---- sky + light (bridge rig) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), grey: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.grey.cloud)) };
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    // ---- London ----
    const b = new Batch();
    const road = lam("asphalt", () => ({ map: rep(asphalt(), 150, 3) })), pave = lam("slabs", () => ({ map: rep(slabs("slabs", "#cfc8bc"), 1, 1) }));
    const paveM = (x0: number, x1: number, z0: number, z1: number) => { const p = quad(V(x0, 0.15, z1), V(x1, 0.15, z1), V(x1, 0.15, z0), V(x0, 0.15, z0), (x1 - x0) / 3, (z1 - z0) / 3); b.add(p, pave); };
    b.add(quad(V(-300, 0, 44.4), V(300, 0, 44.4), V(300, 0, 34.6), V(-300, 0, 34.6)), road);
    paveM(-300, 300, -400, 34.6); paveM(-300, 300, 44.4, 400);
    const curb = lam("curb", () => ({ color: "#d9d4ca" })), white = lam("lineWhite", () => ({ color: "#f4f1ea" })), yellow = lam("lineYellow", () => ({ color: "#f2c230" }));
    b.add(boxGeo(V(-300, 0, 34.45), V(300, 0.16, 34.65)), curb); b.add(boxGeo(V(-300, 0, 44.35), V(300, 0.16, 44.55)), curb);
    for (let x = -300; x < 300; x += 6) b.add(boxGeo(V(x, 0, 39.42), V(x + 3, 0.012, 39.58)), white);
    for (const z of [34.8, 34.98]) b.add(boxGeo(V(-300, 0, z), V(-2, 0.012, z + 0.1)), yellow);
    // the tower
    const glassM = lam("tglass", () => ({ map: towerGlass() })), sideM = lam("tside", () => ({ map: sideTex() }));
    const garden = lam("garden", () => ({ color: "#6fae55" })), core = lam("core", () => ({ color: "#e9e2d4" }));
    b.add(grid(24, 30, (u, v) => facadePt(u * 2 - 1, v), (u, v) => [((u * 2 - 1) * hw(v)) / 6, (v * TH) / 14.4]), glassM);
    b.add(grid(12, 30, (u, v) => [-(u * 2 - 1) * hw(v), v * TH, ZB], (u, v) => [((u * 2 - 1) * hw(v)) / 6, (v * TH) / 14.4]), glassM);
    b.add(grid(6, 30, (u, v) => [hw(v), v * TH, zf(v) + u * (ZB - zf(v))], (u, v) => [u * 2.5, (v * TH) / 8]), sideM);
    b.add(grid(6, 30, (u, v) => [-hw(v), v * TH, ZB + u * (zf(v) - ZB)], (u, v) => [u * 2.5, (v * TH) / 8]), sideM);
    b.add(grid(16, 6, (u, w) => { const x = (u * 2 - 1) * hw(1), fz = zf(1) - CONC * (1 - (u * 2 - 1) ** 2); return [x, TH, fz + w * (ZB - fz)]; }, (u, w) => [u * 4, w * 4]), garden);
    b.add(boxGeo(V(-12, TH, -10), V(12, TH + 3.5, 12)), glassM);
    b.add(boxGeo(V(-15, 0, -12), V(15, 4.5, 8)), core);
    // street furniture: lamp posts, phone box, plane trees
    const iron = lam("iron", () => ({ color: "#2c2f38" })), lampG = new THREE.MeshBasicMaterial({ color: "#fff2c8" });
    for (let x = -120; x <= 120; x += 16) for (const z of [33.9, 45.1]) {
      if (blocked(x - 0.3, x + 0.3, 0, 5.4, z - 0.3, z + 0.3)) continue;
      b.add(new THREE.CylinderGeometry(0.07, 0.11, 5, 8).translate(x, 2.65, z), iron);
      b.add(boxGeo(V(x - 0.22, 5.1, z - 0.22), V(x + 0.22, 5.6, z + 0.22)), lampG);
      b.add(new THREE.ConeGeometry(0.34, 0.3, 4).rotateY(Math.PI / 4).translate(x, 5.75, z), iron);
    }
    const phone = lam("phone", () => ({ map: phoneTex() })), red = lam("phoneRed", () => ({ color: "#cf2a2a" }));
    b.add(boxGeo(V(-11.5, 0.15, 32.6), V(-10.5, 2.6, 33.6)), phone); b.add(boxGeo(V(-11.6, 2.6, 32.5), V(-10.4, 2.85, 33.7)), red);
    const leaves = lam("plane", () => ({ color: "#5d9e45" })), bark = lam("bark", () => ({ color: "#8a7a62" }));
    const tree = (x: number, y: number, z: number, h: number) => {
      if (blocked(x - 2, x + 2, y, y + h, z - 2, z + 2)) return;
      b.add(new THREE.CylinderGeometry(0.15, 0.22, h * 0.55, 8).translate(x, y + h * 0.27, z), bark);
      for (let k = 0; k < 5; k++) b.add(new THREE.SphereGeometry(h * (0.2 + 0.05 * (k % 2)), 14, 10).translate(x + Math.cos(k * 1.3) * h * 0.15, y + h * (0.62 + 0.06 * (k % 3)), z + Math.sin(k * 1.3) * h * 0.15), leaves);
    };
    for (const x of [-38, -22, 26, 42, 60]) tree(x, 0.15, 46.5, 7);
    // blocks: north side flanking the tower, south row across the street, a second ring for the skyline
    let si = 0;
    for (const [x0, x1] of [[-80, -62], [-62, -46], [-46, -30], [30, 46], [46, 62], [62, 80]]) block(b, x0, x1, 12, 28, 16 + ((si * 7) % 12), si++);
    for (let x = -96; x < 96; x += 16) block(b, x, x + 15.6, 52, 68, 14 + ((si * 5) % 10), si++);
    for (let k = 0; k < 40; k++) {
      const x = -220 + (k % 10) * 44 + 10 * hh(k), z = k < 20 ? -40 - Math.floor(k / 10) * 46 : 86 + Math.floor((k - 20) / 10) * 46;
      block(b, x, x + 24 + 10 * hh(k, 2), z, z + 26, 18 + 26 * hh(k, 3), si++);
    }
    // a distant egg-shaped tower on the skyline
    const egg = new THREE.LatheGeometry(Array.from({ length: 24 }, (_, i) => { const v = i / 23; return new THREE.Vector2(Math.max(0.01, 17 * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.08)) * (1 - 0.25 * v)), v * 110); }), 28);
    b.add(egg.translate(-130, 0, -160), lam("egg", () => ({ color: "#5f86b8" })));
    b.build(R);
    // car + bus + louvres
    this.car = new Car(R);
    const busM = lam("bus", () => ({ map: busTex() })), busTop = lam("busTop", () => ({ color: "#d42a2a" }));
    const bm = new THREE.Mesh(boxGeo(V(-5.2, 0.35, -1.25), V(5.2, 4.4, 1.25)), busM); bm.castShadow = bm.receiveShadow = true; this.bus.add(bm);
    const bt = new THREE.Mesh(boxGeo(V(-5.2, 4.4, -1.25), V(5.2, 4.5, 1.25)), busTop); this.bus.add(bt);
    for (const x of [-3.4, 3.4]) for (const z of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16).rotateX(Math.PI / 2), lam("tyre2", () => ({ color: "#2b2b33" }))); w.position.set(x, 0.5, z); this.bus.add(w); }
    R.add(this.bus);
    const fin = lam("fin", () => ({ color: "#e8e4dc" }));
    for (let k = 0; k < 10; k++) {
      const v = 0.12 + k * 0.035, w = 2 * hw(v) + 1;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 2.2), fin);
      m.position.set(0, v * TH, zf(v) + 0.8); m.castShadow = m.receiveShadow = true; m.userData.y = v * TH;
      this.louvres.push(m); R.add(m);
    }
    // frying pan
    const panM = twoTone(new THREE.MeshPhongMaterial({ color: "#2a2a30", specular: "#888888", shininess: 50 }));
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.05, 28), panM); dish.position.y = 0.025;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.04), panM); handle.position.set(0.32, 0.04, 0);
    this.pan.add(dish, handle); this.pan.position.set(...PAN); this.pan.rotation.y = -0.5; R.add(this.pan);
    // glare: blaze on the facade, beam, hot spots, rays
    this.blaze = halo(new THREE.Color(5, 4.2, 2.6)); { const a = facadePt(0, 0.33); this.blaze.position.set(a[0], a[1], a[2] + 2); } this.blaze.scale.setScalar(10); R.add(this.blaze);
    this.spotGlow = halo(new THREE.Color(3, 2.4, 1.4)); R.add(this.spotGlow);
    this.carGlow = halo(new THREE.Color(3.5, 2.6, 1.4)); R.add(this.carGlow);
    this.beamMat = new THREE.ShaderMaterial({
      uniforms: { k: { value: 0.2 }, col: { value: new THREE.Color(1, 0.85, 0.55) } },
      vertexShader: "varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); vY = uv.y; gl_Position = projectionMatrix * mv; }",
      fragmentShader: "uniform float k; uniform vec3 col; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); gl_FragColor = vec4(col * k * f * (0.35 + 0.65 * vY), 1.0); }",
      blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    });
    const coneBetween = (a: V3, c: V3, ra: number, rc: number, mat: THREE.Material) => {
      const A = V(...a), Cc = V(...c), len = A.distanceTo(Cc);
      const g = new THREE.CylinderGeometry(rc, ra, len, 32, 1, true); // top = c end
      const m = new THREE.Mesh(g, mat);
      m.position.copy(A).lerp(Cc, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), Cc.clone().sub(A).normalize());
      m.layers.set(NOINK); m.renderOrder = 7; R.add(m); return m;
    };
    this.beam = coneBetween([FACADE[0], FACADE[1] - 6, FACADE[2]], [SPOT[0], 0.6, SPOT[2]], 16, 2.2, this.beamMat);
    const rayM = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.2, 1.2), fog: false });
    for (let k = 0; k < 16; k++) {
      const u = (k % 4) / 3 * 1.6 - 0.8, v = 0.18 + Math.floor(k / 4) * 0.15, a = facadePt(u, v);
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 6).translate(0, 0.5, 0), rayM);
      r.position.set(...a); r.quaternion.setFromUnitVectors(V(0, 1, 0), V(SPOT[0] - a[0], 1 - a[1], SPOT[2] - a[2]).normalize());
      r.userData.len = Math.hypot(SPOT[0] - a[0], 1 - a[1], SPOT[2] - a[2]); r.layers.set(NOINK); this.rays.push(r); R.add(r);
    }
    // rain
    this.rain = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.012, 0.55), new THREE.MeshBasicMaterial({ color: "#e8eef6", transparent: true, opacity: 0.45, depthWrite: false, fog: false }), 900);
    this.rain.layers.set(NOINK); this.rain.frustumCulled = false; R.add(this.rain);
    // ---- park ----
    const p = new Batch();
    p.add(quad(V(PARK[0] - 120, 0, PARK[2] + 120), V(PARK[0] + 120, 0, PARK[2] + 120), V(PARK[0] + 120, 0, PARK[2] - 120), V(PARK[0] - 120, 0, PARK[2] - 120), 60, 60), lam("grassHD", () => ({ map: grassHD() })));
    p.add(quad(V(PARK[0] - 120, 0.01, PARK[2] - 3), V(PARK[0] + 120, 0.01, PARK[2] - 3), V(PARK[0] + 120, 0.01, PARK[2] - 6), V(PARK[0] - 120, 0.01, PARK[2] - 6)), lam("path", () => ({ color: "#e2cfa4" })));
    const ptree = (x: number, z: number, h: number) => {
      p.add(new THREE.CylinderGeometry(0.2, 0.3, h * 0.5, 8).translate(x, h * 0.25, z), bark);
      for (let k = 0; k < 6; k++) p.add(new THREE.SphereGeometry(h * 0.22, 14, 10).translate(x + Math.cos(k) * h * 0.18, h * (0.6 + 0.07 * (k % 3)), z + Math.sin(k) * h * 0.18), leaves);
    };
    for (let k = 0; k < 14; k++) ptree(PARK[0] - 40 + 80 * hh(k, 4), PARK[2] - 14 - 40 * hh(k, 5), 6 + 4 * hh(k, 6));
    p.add(boxGeo(V(PARK[0] - 3.5, 0.45, PARK[2] - 2.6), V(PARK[0] - 1.5, 0.52, PARK[2] - 2.1)), lam("bench", () => ({ color: "#a8724a" })));
    for (const x of [-3.3, -1.7]) p.add(boxGeo(V(PARK[0] + x - 0.05, 0, PARK[2] - 2.5), V(PARK[0] + x + 0.05, 0.45, PARK[2] - 2.2)), iron);
    p.build(R);
    this.lensBeam = coneBetween([PARK[0] + 0.22, 0.62, PARK[2] + 0.2], [PARK[0] + 0.35, 0.03, PARK[2] + 0.45], 0.1, 0.012, this.beamMat.clone());
    this.leafDot = halo(new THREE.Color(5, 4, 2)); this.leafDot.position.set(PARK[0] + 0.35, 0.04, PARK[2] + 0.45); R.add(this.leafDot);
    // ---- Las Vegas ----
    const v = new Batch(), vx = VEGAS[0], vz = VEGAS[2];
    v.add(quad(V(vx - 150, 0, vz + 150), V(vx + 150, 0, vz + 150), V(vx + 150, 0, vz - 150), V(vx - 150, 0, vz - 150), 75, 75), lam("deck", () => ({ map: rep(slabs("deckT", "#efd9b0"), 1, 1) })));
    v.add(quad(V(vx - 11, 0.02, vz + 21), V(vx + 11, 0.02, vz + 21), V(vx + 11, 0.02, vz + 11), V(vx - 11, 0.02, vz + 11)), lam("pool", () => ({ color: "#2a8fe8" })));
    const rim = lam("rim", () => ({ color: "#f7f1e1" }));
    for (const [a, c] of [[V(vx - 11.5, 0, vz + 10.5), V(vx + 11.5, 0.12, vz + 11)], [V(vx - 11.5, 0, vz + 21), V(vx + 11.5, 0.12, vz + 21.5)], [V(vx - 11.5, 0, vz + 11), V(vx - 11, 0.12, vz + 21)], [V(vx + 11, 0, vz + 11), V(vx + 11.5, 0.12, vz + 21)]] as const) v.add(boxGeo(a, c), rim);
    const hotel = lam("hotelGlass", () => ({ map: towerGlass(true) })), RH = 45, HZ = vz + 12;
    v.add(grid(28, 20, (u, w) => { const a = (u * 2 - 1) * 0.75; return [vx + RH * Math.sin(a), w * 80, HZ - RH * Math.cos(a)]; }, (u, w) => [(u * 2 - 1) * 0.75 * RH / 6, (w * 80) / 14.4]), hotel);
    v.add(grid(28, 4, (u, w) => { const a = (u * 2 - 1) * 0.75; return [vx + (RH + 14 * w) * Math.sin(a), 80, HZ - (RH + 14 * w) * Math.cos(a)]; }, () => [0, 0]), lam("hotelRoof", () => ({ color: "#e9d8b8" })));
    const lounger = lam("lounger", () => ({ color: "#f7f3ea" })), cushion = lam("cushion", () => ({ color: "#3ec1c9" })), frond = lam("frond", () => ({ color: "#4f9a3c" })), trunk = lam("trunk", () => ({ color: "#a8845a" }));
    for (let k = 0; k < 7; k++) {
      const x = vx - 9 + k * 3;
      v.add(boxGeo(V(x - 0.4, 0.3, vz + 4.2), V(x + 0.4, 0.42, vz + 6.6)), lounger); v.add(boxGeo(V(x - 0.36, 0.42, vz + 4.3), V(x + 0.36, 0.5, vz + 6.5)), cushion);
      v.add(boxGeo(V(x - 0.4, 0.42, vz + 4.2), V(x + 0.4, 1.1, vz + 4.5)), lounger);
      if (k % 2 === 0) { v.add(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6).translate(x + 1.5, 1.2, vz + 5), iron); v.add(new THREE.ConeGeometry(1.3, 0.5, 12).translate(x + 1.5, 2.5, vz + 5), lam(`para${k}`, () => ({ color: ["#ff7a59", "#f7c948", "#e05a8c", "#3ec1c9"][k % 4] }))); }
    }
    for (let k = 0; k < 9; k++) {
      const x = vx - 22 + k * 5.5 + 2 * hh(k, 8), z = vz - 2 - 4 * hh(k, 9), h = 7 + 3 * hh(k, 10);
      if (blocked(x - 1, x + 1, 0, h, z - 1, z + 1)) continue;
      for (let s = 0; s < 6; s++) v.add(new THREE.CylinderGeometry(0.2, 0.26, h / 6 + 0.05, 8).translate(x + 0.3 * Math.sin((s / 6) * 1.5), (s + 0.5) * (h / 6), z), trunk);
      for (let f = 0; f < 7; f++) {
        const a = (f / 7) * Math.PI * 2, g = new THREE.SphereGeometry(1, 10, 6).scale(2.2, 0.12, 0.5).translate(1.9, -0.35, 0).rotateZ(-0.35).rotateY(a);
        v.add(g.translate(x + 0.4, h, z), frond);
      }
    }
    v.build(R);
    this.vBlaze = halo(new THREE.Color(5, 3.6, 2.0)); this.vBlaze.position.set(vx, 30, HZ - RH + 2); this.vBlaze.scale.setScalar(34); R.add(this.vBlaze);
    this.vGlow = halo(new THREE.Color(3, 2.2, 1.1)); this.vGlow.position.set(VSPOT[0], 0.5, VSPOT[2]); this.vGlow.scale.setScalar(4.5); R.add(this.vGlow);
    this.vBeam = coneBetween([vx, 30, HZ - RH + 2], [VSPOT[0], 0.6, VSPOT[2]], 14, 2, this.beamMat.clone());
  }

  /** sun direction toward the sun: camera-relative per shot (preset az/el), frozen on the shot's first frame */
  private shotSun(id: number, light: Light) {
    let s = this.sunCache.get(id);
    if (!s) {
      const c = camAt(id, SHOTS[id - 1].a), P = LIGHTS[light];
      const fwd = V(c.look[0] - c.pos[0], 0, c.look[2] - c.pos[2]).normalize(), right = V(-fwd.z, 0, fwd.x);
      const az = THREE.MathUtils.degToRad(AZ[id] ?? P.az), el = THREE.MathUtils.degToRad(P.el);
      s = fwd.multiplyScalar(Math.cos(az)).addScaledVector(right, Math.sin(az)).multiplyScalar(Math.cos(el)).add(V(0, Math.sin(el), 0)).normalize();
      this.sunCache.set(id, s);
    }
    return s;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = SHOTS[id - 1], t = f / FPS, lt = (f - s.a) / FPS, P = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f), kick = kickAt(f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll + kick * 0.02);
    cam.fov = c.fov * (1 - kick * 0.02); cam.near = 0.05; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus), sunDir = this.shotSun(id, s.light);
    // ---- light rig ----
    this.hemi.color.set(P.sky); this.hemi.groundColor.set(P.ground); this.hemi.intensity = P.hemiI;
    this.sun.color.set(P.sunCol); this.sun.intensity = P.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 8, 10, 140);
    this.sun.position.copy(focus).addScaledVector(sunDir, 300); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 700; sc.updateProjectionMatrix();
    this.sun.shadow.bias = P.bias; this.sun.shadow.normalBias = P.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...P.lit); TONE.uShadeCol.value.set(...P.shade); TONE.uShadeLift.value.set(...P.lift);
    TONE.uLambert.value = P.lambert; TONE.uSideK.value = P.sideK; TONE.uTerm.value = P.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...P.charTint); CHAR.uCharShade.value = P.charShade; CHAR.uGrad.value = P.charGrad; CHAR.uBodyGrad.value = P.bodyGrad; CHAR.uSideTint.value.set(...P.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((d) => THREE.MathUtils.degToRad(d)); su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(P.fog, this.fog.color); this.fog.near = s.set === "london" && dist > 60 ? 120 : P.fogNear; this.fog.far = s.set === "london" && dist > 60 ? 700 : P.fogFar * 1.6;
    scene.fog = this.fog; scene.background = null;
    const grey = s.light === "grey";
    this.clouds.forEach((m, i) => {
      const a = (i / this.clouds.length) * Math.PI * 2 + 0.3, d = grey ? 300 + (i % 3) * 40 : 620 + (i % 3) * 60, w = (grey ? 260 : 140) + (i % 4) * 30;
      m.position.set(cam.position.x + Math.cos(a) * d, (grey ? 70 : 130) + (i % 4) * 30, cam.position.z + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
      m.visible = grey || i % 2 === 0;
    });
    // ---- London props ----
    const melt = id === 1 ? 0.25 + 0.75 * smooth(lt / 3) : id === 3 ? 0 : 1, drive = id === 3 ? -22 * (1 - easeOut(lt / 1.8)) : 0;
    this.car.pose(melt, t, drive);
    this.bus.visible = id === 2;
    this.bus.position.set(id === 2 ? 40 - 8 * lt : 10 - 6 * (t - C.s7), 0, 42);
    const lv = id === 13 ? clamp01((lt - (C.kozyrek - 1.1 - C.s12)) / 2.2) : id === 14 ? 1 : 0;
    this.louvres.forEach((m, k) => { const u = clamp01(lv * 1.6 - k * 0.06); m.visible = lv > 0; m.position.y = m.userData.y + (1 - easeOut(u)) * 60; });
    // ---- glare ----
    const sunny = s.set === "london" && !grey && id !== 3 && id !== 13;
    const glareK = id === 9 ? smooth((t - C.bylo + 0.4) / 0.6) : id === 12 ? 1.3 : id === 10 ? 0.8 : sunny ? 1 : id === 13 && lv > 0 ? 0 : 0;
    this.blaze.visible = glareK > 0; (this.blaze.material as THREE.SpriteMaterial).opacity = 0.6 * glareK;
    this.beam.visible = glareK > 0 && id !== 1 && id !== 4 && id !== 6; this.beamMat.uniforms.k.value = 0.22 * glareK;
    this.spotGlow.visible = glareK > 0 && id !== 1 && id !== 4 && id !== 6; this.spotGlow.position.set(SPOT[0], 0.25, SPOT[2]); this.spotGlow.scale.setScalar(5.5);
    (this.spotGlow.material as THREE.SpriteMaterial).opacity = 0.55 * glareK;
    this.carGlow.visible = glareK > 0 && (id === 1 || id === 4 || id === 5); this.carGlow.position.set(CAR[0] + 1.05, 0.95, CAR[2] + 1.15); this.carGlow.scale.setScalar(id === 1 || id === 4 ? 0.5 : 2);
    (this.carGlow.material as THREE.SpriteMaterial).opacity = 0.22 + 0.05 * Math.sin(t * 9);
    const rayP = id === 10 ? smooth((lt - 0.3) / 2.2) : id === 12 ? 1 : 0;
    this.rays.forEach((r, k) => { r.visible = rayP > 0; const u = clamp01(rayP * 1.4 - (k % 4) * 0.08); r.scale.set(1, Math.max(0.01, u * r.userData.len), 1); });
    this.pan.visible = id === 6;
    // rain
    this.rain.visible = grey;
    if (grey) {
      const m = new THREE.Matrix4(), qd = cam.quaternion, pos = V(0, 0, 0), sc1 = V(1, 1, 1);
      for (let i = 0; i < 900; i++) {
        const x = cam.position.x + (hh(i) - 0.5) * 30, z = cam.position.z - 2 - hh(i, 2) * 26, y = cam.position.y + 10 - ((hh(i, 3) * 20 + t * 14) % 20);
        m.compose(pos.set(x, y, z), qd, sc1); this.rain.setMatrixAt(i, m);
      }
      this.rain.instanceMatrix.needsUpdate = true;
    }
    // park + Vegas
    const dym = clamp01((t - C.tochku) / 1.2);
    this.lensBeam.visible = id === 11; (this.lensBeam.material as THREE.ShaderMaterial).uniforms.k.value = 0.9;
    this.leafDot.visible = id === 11; this.leafDot.scale.setScalar(0.12 + 0.12 * dym + 0.02 * Math.sin(t * 20));
    this.vBlaze.visible = this.vGlow.visible = this.vBeam.visible = id === 14;
    (this.vBeam.material as THREE.ShaderMaterial).uniforms.k.value = 0.25;
    this.stage(id, f, t, lt, cam, sunDir);
    return focus;
  }

  // ---------------- cast + effects per shot ----------------
  private stage(id: number, f: number, t: number, lt: number, cam: THREE.PerspectiveCamera, sunDir: THREE.Vector3) {
    const people: Person[] = [], fx: FxP[] = [];
    const pp = (o: Outfit, seed: number, x: number, y: number, z: number, fo: FrontOpts, scale = 1) => people.push({ o, seed, x, y, z, fo: { blink: lidAt(f, seed), ...fo }, scale });
    const heat = (x: number, y: number, z: number, k = 1) => {
      for (let i = 0; i < 3; i++) {
        const u = q((t * 0.7 + i / 3) % 1);
        fx.push({ key: `heat${u}`, cw: 200, ch: 400, soft: true, draw: (p) => { const g = p.g; g.globalAlpha = Math.sin(u * Math.PI) * 0.8; for (const x0 of [50, 100, 150]) p.line(Array.from({ length: 12 }, (_, j) => [x0 + 14 * Math.sin(j * 1.1 + u * 9 + x0), 380 - j * 32] as [number, number]), "#ffd08a", 6, false); g.globalAlpha = 1; }, x: x + (i - 1) * 0.6, y: y + u * 0.8, z, w: 0.5 * k, h: 1 * k });
      }
    };
    const puff = (x: number, y: number, z: number, u: number, w = 0.5) => fx.push({ key: `puff${q(u)}`, cw: 300, ch: 300, soft: true, draw: (p) => fxPuff(p, q(u)), x, y: y + u * 0.5, z, w, h: w });
    const burst = (x: number, y: number, z: number, u: number, w: number, col = "#ffffff") => fx.push({ key: `burst${col}${q(u)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u), col), x, y, z, w, h: w });
    const cx = CAR[0], cz = CAR[2];
    switch (id) {
      case 1: heat(cx + 1.2, 1.2, cz + 0.9, 0.7); break;
      case 2: for (let k = 0; k < 14; k++) { const z = k % 2 ? 46 + hh(k) * 4 : 30 + hh(k) * 3.5; pp(LONDONERS[k % 5], k + 3, -40 + k * 6 + (k % 2 ? -1 : 1) * 1.2 * t, 0.15, z, { mode: "stroll", phase: (t + hh(k)) % 1, expr: "neutral" }); } break;
      case 3: {
        const out = lt > 2.1, w = clamp01((lt - 2.3) / 3);
        if (out) pp(MARTIN, 1, cx - 1.2 - 6 * w, 0.15 * clamp01(w * 4), cz + 1.4 + 3 * w, { mode: w > 0 && w < 1 ? "stroll" : "stand", phase: (lt * 1.1) % 1, expr: t > L(C.uhodit) ? "whistle" : "smile_closed" });
        for (let k = 0; k < 4; k++) pp(LONDONERS[k], 20 + k, cx + 6 + k * 4.5, 0.15, 31 + hh(k, 7) * 2, { mode: "stroll", phase: (t + hh(k)) % 1, expr: "neutral" });
        break;
      }
      case 4: {
        const shock = t > L(C.zerkalo) - 0.4;
        pp(MARTIN, 1, cx + 5.6, 0, cz + 2.2, { mode: "stand", expr: shock ? "shock" : "smile_closed", prop: shock ? null : ["hold", "coffee"] });
        if (t > L(C.zerkalo) - 0.4 && t < L(C.zerkalo) + 0.6) burst(cx + 1.3, 1.05, cz + 1.0, clamp01((t - L(C.zerkalo) + 0.4)), 0.4, "#ffe3a0");
        heat(cx + 1.2, 1.2, cz + 0.9, 0.6); heat(cx, 0.9, cz + 1.0, 0.8);
        break;
      }
      case 5: case 12: {
        for (let k = 0; k < 6; k++) {
          const x = id === 5 ? cx + (k < 3 ? -4.3 + k * 0.75 : 2.6 + (k - 3) * 0.75) : cx - 3 + k * 1.25, z = id === 5 ? cz + 0.6 + (k % 2) * 0.8 : cz - 2.1 - (k % 2) * 0.7, flash = (Math.floor(t * 6) + k * 3) % 7 === 0;
          pp(REPORTERS[k], 40 + k, x, id === 5 ? 0 : 0.15, z, { mode: "stand", expr: k % 3 === 0 ? "shock" : k % 3 === 1 ? "grin" : "nervous", prop: k % 2 ? ["raise", "camera"] : ["hold", "notepad"] });
          if (flash && k % 2 && id === 5) burst(x + 0.25, 1.85, z + 0.2, 0.2, 0.7);
        }
        if (id === 5) heat(cx, 1.1, cz + 0.9, 1);
        break;
      }
      case 6: {
        const crack = C.yaichnitsu - 0.9;
        pp(REPORTERS[3], 43, PAN[0] - 0.5, 0.15, PAN[2] - 0.8, { mode: "stand", expr: t > L(C.yaichnitsu) ? "grin" : "neutral", prop: ["hold", "spatula"] });
        if (t < crack) fx.push({ key: "eggShell", cw: 200, ch: 240, draw: (p) => p.ell(100, 120, 70, 92, "#fbf4e6", 8), x: PAN[0], y: PAN[1] + 0.25 + Math.max(0, crack - 0.4 - t) * 0.3, z: PAN[2], w: 0.06, h: 0.075 });
        else {
          const u = q(clamp01((t - crack) / 0.5));
          fx.push({ key: `egg${u}`, cw: 400, ch: 400, flat: true, draw: (p) => { p.ell(200, 200, 60 + 110 * u, 50 + 95 * u, "#fffdf6", 7); p.ell(200, 196, 46, 40, "#ffb21f", 6); }, x: PAN[0], y: PAN[1] + 0.058, z: PAN[2], w: 0.3, h: 0.3 });
          if (t > crack + 0.3) for (let k = 0; k < 3; k++) puff(PAN[0] + (k - 1) * 0.08, PAN[1] + 0.12, PAN[2], q((t * 0.9 + k / 3) % 1), 0.22);
        }
        heat(PAN[0], PAN[1] + 0.05, PAN[2] - 0.3, 0.5);
        break;
      }
      case 7: {
        pp(LONDONERS[3], 61, -6.4, 0.15, 46.3, { mode: "stand", expr: t > L(C.zharilkoy) ? "shock" : "smile", prop: ["raise", "walkie"] });
        if (t > L(C.zharilkoy)) burst(FACADE[0], FACADE[1] - 8, FACADE[2] + 6, clamp01((t - L(C.zharilkoy)) / 0.5), 22, "#ffb347");
        break;
      }
      case 8: case 9: {
        for (let k = 0; k < 7; k++) {
          const x = -16 + k * 2.6 + (k % 2 ? 0.4 : -0.4) * (t - C.s7), z = 29.5 + (k % 3) * 1.6;
          pp(LONDONERS[k % 5], 70 + k, x, 0.15, z, { mode: "stroll", phase: (t + hh(k)) % 1, expr: id === 8 ? "neutral" : t > L(C.bylo) ? "nervous" : "neutral", prop: id === 8 || t < L(C.bylo) - 0.2 ? ["raise", "umbrella"] : null });
        }
        break;
      }
      case 11: {
        pp(KID, 90, PARK[0], 0, PARK[2], { mode: "stand", expr: t > L(C.dymitsya) ? "grin" : "smile_closed", prop: ["hold", "magnifier"], look: 1 });
        const burn = clamp01((t - C.tochku) / 1.5);
        fx.push({ key: `leaf${q(burn, 10)}`, cw: 300, ch: 240, flat: true, draw: leafTex(q(burn, 10)), x: PARK[0] + 0.35, y: 0.02, z: PARK[2] + 0.45, w: 0.16, h: 0.13, rot: 0.6 });
        if (t > C.dymitsya - 0.3) for (let k = 0; k < 3; k++) puff(PARK[0] + 0.35, 0.05, PARK[2] + 0.45, q((t * 0.8 + k / 3) % 1), 0.12);
        break;
      }
      case 13: {
        const paid = t > L(C.s12) + 1.4;
        pp(DEV, 101, cx - 8.7, 0.15, cz - 3.6, { mode: "stand", expr: paid ? "smile" : "nervous", prop: ["hold", "cheque"] });
        pp(MARTIN, 1, cx - 7.2, 0.15, cz - 3.4, { mode: "stand", expr: paid ? "grin" : "stern", prop: ["hold", "coffee"] });
        break;
      }
      case 14: {
        for (let k = 0; k < 5; k++) {
          const x = VEGAS[0] - 9 + (k + (k > 1 ? 1 : 0)) * 3, hot = k === 2, jump = hot && t > L(C.bassein) ? Math.sin(clamp01((t - L(C.bassein)) / 0.6) * Math.PI) * 0.6 : 0;
          pp(TOURISTS[k], 120 + k, hot ? VSPOT[0] : x, 0.42 + jump, VEGAS[2] + 5.6, { mode: hot && jump > 0 ? "stand" : "sit", expr: hot ? (t > L(C.vegas) ? "shock" : "smile_closed") : k % 2 ? "smile" : "neutral", prop: hot ? null : ["hold", "cocktail"] });
          if (hot && t > L(C.vegas) - 0.6) for (let i = 0; i < 3; i++) puff(VSPOT[0] + (i - 1) * 0.12, 1.75 + jump, VEGAS[2] + 5.65, q((t * 1.1 + i / 3) % 1), 0.35);
        }
        heat(VSPOT[0], 0.8, VEGAS[2] + 5.8, 0.9);
        break;
      }
    }
    // ---- assign drawings ----
    const right = V(1, 0, 0).applyQuaternion(cam.quaternion);
    const l2 = Math.round(Math.atan2(-sunDir.y, sunDir.dot(right)) / (Math.PI / 4)) * (Math.PI / 4);
    while (this.actors.length < people.length) this.actors.push(new Actor(this.root, BODY));
    while (this.fxs.length < fx.length) this.fxs.push(new Fx(this.root));
    while (this.blobs.length < people.length) this.blobs.push(new Fx(this.root));
    const tmp = V(0, 0, 0);
    people.forEach((pe, i) => {
      const d = cam.position.distanceTo(tmp.set(pe.x, pe.y + 1, pe.z)) / (pe.scale ?? 1), [w, h, k] = tier(d), fo = { ...pe.fo, light: l2, seed: pe.seed };
      const key = JSON.stringify({ o: pe.seed, fo }, (_k, v) => (typeof v === "number" ? q(v, 60) : v));
      const a = this.actors[i];
      a.r = this.pool.req(key, w, h, k, (p) => bodyFront(p, pe.o, fo));
      a.mesh.visible = true; a.mesh.position.set(pe.x, pe.y, pe.z); a.mesh.scale.setScalar(pe.scale ?? 1);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - pe.x, cam.position.z - pe.z), 0);
      const bl = this.blobs[i];
      bl.r = this.pool.req("blob|contact", 128, 128, 1, (p) => fxContact(p, "#5a5a80"));
      bl.mesh.visible = pe.fo.mode !== "sit"; bl.mesh.position.set(pe.x, pe.y + 0.02, pe.z); bl.mesh.rotation.set(-Math.PI / 2, 0, 0); bl.mesh.scale.set(0.55, 0.4, 1);
    });
    fx.forEach((e, i) => {
      const m = this.fxs[i];
      m.r = this.pool.req(e.key, e.cw, e.ch, 1, e.draw); m.use(!!e.soft);
      m.mesh.visible = true; m.mesh.position.set(e.x, e.y + (e.flat ? 0 : e.h / 2), e.z); m.mesh.scale.set(e.w, e.h, 1);
      if (e.flat) m.mesh.rotation.set(-Math.PI / 2, 0, e.rot ?? 0); else m.mesh.quaternion.copy(cam.quaternion);
    });
    for (let i = people.length; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    for (let i = people.length; i < this.blobs.length; i++) this.blobs[i].mesh.visible = false;
    for (let i = fx.length; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of this.actors) if (a.mesh.visible) a.bind();
    for (const b of [...this.fxs, ...this.blobs]) if (b.mesh.visible) b.bind();
  }
}
/** per-shot sun azimuth overrides (degrees from the camera's forward axis; 180 = behind the lens) */
const AZ: Record<number, number> = { 2: 140, 7: 150, 10: 150, 12: 140, 13: 120, 14: 160 };
