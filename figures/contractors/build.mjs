// Fig: Contractors. A rolling tool chest with one drawer per trade. Each fix in a plan routes to one
// trade; that drawer slides open and the readout gives how many contractors the site lists for it.
import { readFileSync } from "node:fs";
import { k, setup, labelPlate, knob, screws, emit } from "../common.mjs";

const src = readFileSync(new URL("../../src/data/contractors.ts", import.meta.url), "utf8");
const count = (cat) => (src.match(new RegExp(`category: '${cat}'`, "g")) || []).length;
const TRADES = [
  { cat: "Energy Auditors", say: "Energy audits" },
  { cat: "Building Envelope", say: "Envelope and insulation" },
  { cat: "Lighting and Controls", say: "Lighting and controls" },
  { cat: "HVAC Upgrades", say: "Heating and cooling" },
].map((t) => ({ ...t, n: count(t.cat) }));
console.log(TRADES.map((t) => `${t.cat}: ${t.n}`).join(", "));

const BODY = { x: -60, y: -34, w: 120, d: 60, r: 3 };
const YF = BODY.y + BODY.d; // front face plane
const Z0 = 12; // body bottom (casters below)
const DRAWER_H = [16, 16, 14, 14]; // bottom to top
const GAP = 2.2;
const DEPTH = 50;
const OPEN = 34;

const zs = []; { let z = Z0 + 4; for (const h of DRAWER_H) { zs.push(z); z += h + GAP; } }
const BODY_TOP = zs[3] + DRAWER_H[3] + 4;

const C = setup([...k.boxCorners({ ...BODY, d: BODY.d + OPEN + 6 }, 0, BODY_TOP + 24)], { azimuth: 38, pad: 16, elevation: 28 });
const { P, S, L, D, at, byDepth } = C;

function floorAndCasters() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BODY, 0, 1, P)}" style="filter:blur(8px)"/>`];
  // floor mat with a rule line around it
  const mat = { x: BODY.x - 18, y: BODY.y - 14, w: BODY.w + 36, d: BODY.d + OPEN + 24, r: 4 };
  out.push(S(k.slabOf(mat, -1, 1, P, 4), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(mat, 4), 0, P, 4), { tone: "faint" }));
  for (const [x, y] of byDepth(k.corners(BODY, 7))) {
    out.push(S(k.slabOf({ x: x - 4, y: y - 4, w: 8, d: 8, r: 1 }, 9, 3, P, 2), { tone: "mid" }));
    out.push(S(k.cylinder(x, y, 1.6, 6.5, 2.5, P, 12), { tone: "mid", crease: "none" }));
    out.push(S(k.cylinder(x, y, 3.4, 0, 6.5, P, 20), { tone: "mid" }));
  }
  return out.join("");
}

function body() {
  const out = [S(k.slabOf(BODY, Z0, BODY_TOP - Z0, P, 4, 0.8), { tone: "mid" })];
  // side handle on the +x face
  const hx = BODY.x + BODY.w;
  for (const y of [-20, 8]) out.push(S(k.slabOf({ x: hx, y: y - 1.6, w: 4, d: 3.2, r: 0.8 }, BODY_TOP - 14, 3, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.slabOf({ x: hx + 3, y: -22, w: 3, d: 32, r: 1.4 }, BODY_TOP - 14, 3, P, 3, 0.4), { tone: "mid" }));
  // top: a rubber mat, a spirit level and a tape measure
  const mat = k.insetPlan(BODY, 4);
  out.push(S(k.slabOf(mat, BODY_TOP, 1, P, 3), { tone: "lo", crease: "none" }));
  const lv = { x: -44, y: -20, w: 56, d: 7, r: 1.2 };
  out.push(S(k.slabOf(lv, BODY_TOP + 1, 5, P, 3, 0.5), { tone: "hi", crease: "lo", inner: L(k.sideSeam(lv, BODY_TOP + 3.5, P, 3), { tone: "faint" }) }));
  out.push(L(k.planOutline({ x: -22, y: -18.6, w: 10, d: 4.2, r: 2 }, BODY_TOP + 6, P, 4), { tone: "mid" }));
  out.push(D([at([-17, -16.5, BODY_TOP + 6])], { size: 0.8 }));
  out.push(screws(C, [[lv.x + 3, lv.y + 3.5, BODY_TOP + 6], [lv.x + lv.w - 3, lv.y + 3.5, BODY_TOP + 6]]));
  out.push(S(k.cylinder(30, 6, 9, BODY_TOP + 1, 6, P, 40, 0.6), { tone: "hi", crease: "lo", inner: L(k.sideArc(30, 6, 9, BODY_TOP + 4, P, 24), { tone: "faint" }) }));
  out.push(L(k.ring(30, 6, 4, BODY_TOP + 7, P, 28), { tone: "lo" }));
  out.push(S(k.slabOf({ x: 21, y: 13, w: 4, d: 6, r: 0.8 }, BODY_TOP + 1, 2, P, 2), { tone: "hi" }));
  out.push(labelPlate(C, { x: 6, y: -24, w: 30, d: 9, r: 1 }, BODY_TOP + 1));
  return out.join("");
}

/** One drawer, built closed. Its group moves out by translateAlong +y. */
function drawer(i) {
  const z = zs[i], h = DRAWER_H[i];
  const x0 = BODY.x + 4, w = BODY.w - 8;
  const out = [];
  // box: floor, back, sides
  out.push(S(k.slabOf({ x: x0 + 1, y: YF - DEPTH, w: w - 2, d: DEPTH - 2, r: 0.6 }, z, 1.4, P, 2), { tone: "lo", crease: "none" }));
  out.push(S(k.slabOf({ x: x0 + 1, y: YF - DEPTH, w: w - 2, d: 1.4, r: 0.3 }, z, h - 2, P, 2), { tone: "mid" }));
  out.push(S(k.slabOf({ x: x0 + 1, y: YF - DEPTH, w: 1.4, d: DEPTH - 2, r: 0.3 }, z, h - 2, P, 2), { tone: "mid" }));
  out.push(contents(i, x0 + 4, YF - DEPTH + 4, z + 1.4, w - 10, DEPTH - 10));
  out.push(S(k.slabOf({ x: x0 + w - 2.4, y: YF - DEPTH, w: 1.4, d: DEPTH - 2, r: 0.3 }, z, h - 2, P, 2), { tone: "mid" }));
  // front panel with a pull bar and a label holder
  const front = { x: x0, y: YF - 2, w, d: 2.6, r: 0.6 };
  out.push(S(k.slabOf(front, z - 1, h, P, 2, 0.4), { tone: "mid" }));
  const fy = YF + 0.6;
  const holder = [[x0 + 8, fy, z + h - 4], [x0 + 26, fy, z + h - 4], [x0 + 26, fy, z + h - 10], [x0 + 8, fy, z + h - 10]].map((q) => at(q));
  out.push(L(`M${holder.map((p) => p.join(" ")).join("L")}Z`, { tone: "lo" }));
  out.push(D([at([x0 + 9.4, fy, z + h - 7]), at([x0 + 24.6, fy, z + h - 7])], { size: 0.4 }));
  for (const px of [x0 + w / 2 - 16, x0 + w / 2 + 16]) out.push(S(k.slabOf({ x: px - 1.4, y: fy - 0.4, w: 2.8, d: 3.6, r: 0.6 }, z + h / 2 - 2.6, 2.4, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.slabOf({ x: x0 + w / 2 - 18, y: fy + 2.6, w: 36, d: 2.4, r: 1.1 }, z + h / 2 - 2.8, 2.6, P, 3, 0.3), { tone: "hi", crease: "lo" }));
  return out.join("");
}

/** Tools laid in each drawer, by trade. */
function contents(i, x, y, z, w, d) {
  const out = [];
  if (i === 0) {
    // auditor: a clipboard and a meter with a dial
    const cb = { x: x + 4, y: y + 6, w: 30, d: 34, r: 1.4 };
    out.push(S(k.slabOf(cb, z, 1.2, P, 3), { tone: "hi", crease: "lo" }));
    out.push(S(k.slabOf({ x: cb.x + 10, y: cb.y - 1, w: 10, d: 5, r: 1 }, z + 1.2, 1.6, P, 2), { tone: "mid" }));
    const rules = [];
    for (let r = 0; r < 5; r++) rules.push(k.lineOnTop([cb.x + 4, cb.y + 9 + r * 4.6], [cb.x + cb.w - 4 - (r % 2) * 7, cb.y + 9 + r * 4.6], z + 1.2, P));
    out.push(L(rules.join(""), { tone: "lo", free: true }));
    const m = { x: x + 48, y: y + 10, w: 22, d: 28, r: 2.4 };
    out.push(S(k.slabOf(m, z, 7, P, 3, 0.6), { tone: "hi", crease: "lo" }));
    out.push(L(k.ring(m.x + 11, m.y + 11, 6, z + 7, P, 32), { tone: "mid" }));
    const t = k.radialTicks(m.x + 11, m.y + 11, 5.4, 20, 5, z + 7, [0.8, 1.8], P, -2.2, 4.4);
    out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
    out.push(knob(C, m.x + 11, m.y + 22, 2.2, z + 7, 1.6, 1));
  } else if (i === 1) {
    // envelope: a caulk gun and a roll of tape
    out.push(S(k.slabOf({ x: x + 6, y: y + 14, w: 44, d: 9, r: 4.4 }, z, 8, P, 6, 0.5), { tone: "hi", crease: "lo", inner: L(k.sideSeam({ x: x + 6, y: y + 14, w: 44, d: 9, r: 4.4 }, z + 4, P, 6), { tone: "faint" }) }));
    out.push(S(k.slabOf({ x: x + 50, y: y + 16.5, w: 10, d: 4, r: 1.6 }, z, 3, P, 2), { tone: "mid" }));
    out.push(S(k.slabOf({ x: x + 22, y: y + 23, w: 7, d: 12, r: 2 }, z, 4, P, 3, 0.4), { tone: "mid" }));
    out.push(S(k.cylinder(x + 82, y + 22, 10, z, 7, P, 40, 0.5), { tone: "hi", crease: "lo" }));
    out.push(S(k.cylinder(x + 82, y + 22, 5, z + 7, 0.01, P, 28), { tone: "lo", crease: "none" }));
    out.push(L(k.ring(x + 82, y + 22, 5, z + 7, P, 28), { tone: "mid" }));
  } else if (i === 2) {
    // lighting: four LED lamps in a foam insert and a sensor puck
    const insert = { x: x + 2, y: y + 8, w: 64, d: 26, r: 2 };
    out.push(S(k.slabOf(insert, z, 2.4, P, 3), { tone: "lo", crease: "none" }));
    for (let b = 0; b < 4; b++) {
      const cx = insert.x + 9 + b * 15.5, cy = insert.y + 13;
      out.push(S(k.cylinder(cx, cy, 5, z + 2.4, 3.6, P, 28, 0.4), { tone: "hi", crease: "lo" }));
      out.push(L(k.ring(cx, cy, 3.2, z + 6, P, 22), { tone: "faint" }));
    }
    out.push(S(k.cylinder(x + 86, y + 21, 8, z, 4, P, 36, 0.5), { tone: "hi", crease: "lo" }));
    out.push(D(k.dotGrid(x + 82.5, y + 17.5, 3, 3, 3.5, z + 4, P), { size: 0.45, tone: "lo" }));
  } else {
    // HVAC: a pipe wrench and a pressure gauge
    out.push(S(k.slabOf({ x: x + 4, y: y + 16, w: 56, d: 6, r: 2.6 }, z, 3.4, P, 4, 0.4), { tone: "hi", crease: "lo" }));
    out.push(S(k.slabOf({ x: x + 54, y: y + 9, w: 12, d: 20, r: 2 }, z, 4.6, P, 3, 0.5), { tone: "hi", crease: "lo" }));
    out.push(S(k.cylinder(x + 58, y + 22, 3, z + 4.6, 1.4, P, 20), { tone: "mid" }));
    out.push(L(k.knurl(x + 58, y + 22, 3, z + 4.6, z + 6, 16, P, 0.2), { tone: "lo" }));
    out.push(S(k.cylinder(x + 88, y + 22, 9, z, 6, P, 40, 0.6), { tone: "hi", crease: "lo" }));
    out.push(L(k.ring(x + 88, y + 22, 7.4, z + 6, P, 40), { tone: "lo" }));
    const t = k.radialTicks(x + 88, y + 22, 6.8, 24, 4, z + 6, [0.8, 1.8], P, -2.3, 4.6);
    out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
    out.push(L(k.lineOnTop([x + 88, y + 22], [x + 88 + 4.6, y + 22 - 4], z + 6, P), { tone: "hi", free: "end" }));
  }
  return out.join("");
}

const svg = k.figureSvg({
  width: C.width,
  height: C.height,
  label: "A rolling tool chest with four drawers, one per trade: energy audits, envelope and insulation, lighting and controls, and heating and cooling. The drawer for the fix in hand slides open to show that trade's tools.",
  body: [
    `<defs>${DRAWER_H.map((_, i) => `<clipPath id="drawer-clip-${i}"><path data-clip="${i}" d=""/></clipPath>`).join("")}</defs>`,
    floorAndCasters(),
    body(),
    ...DRAWER_H.map((_, i) => `<g clip-path="url(#drawer-clip-${i})"><g data-drawer="${i}">${drawer(i)}</g></g>`),
  ],
});

emit("contractors", {
  svg,
  fig: "Fig 6",
  title: "A drawer per trade",
  hint: "Hover to open a drawer",
  readout: `${TRADES[3].say} · ${TRADES[3].n} listed`,
  caption: "",
  aria: { role: "slider", label: "Tool chest: arrow keys open each trade's drawer" },
  data: { P, TRADES, OPEN, YF, zs, DRAWER_H, X0: BODY.x + 4, W: BODY.w - 8 },
});
