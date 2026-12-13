// Fig: About. A survey gantry over a scale model of the Loop. Seven real offices from the 2023
// City of Chicago benchmarking data stand on the table; the probe visits each in turn and the
// readout gives its likely waste a year from the same formula the dashboard uses.
import { readFileSync } from "node:fs";
import { k, setup, basePlate, labelPlate, screws, modelBuilding, emit } from "../common.mjs";

// --- truth: read the buildings and run the dashboard's formula ---
const rows = JSON.parse(readFileSync(new URL("../../public/data/benchmarking.json", import.meta.url)));
const H = rows[0];
const byId = new Map();
for (const r of rows.slice(1)) {
  const o = Object.fromEntries(H.map((h, i) => [h, r[i]]));
  const prev = byId.get(o.id);
  if (!prev || +o.data_year > +prev.data_year) byId.set(o.id, o);
}
const num = (v) => { const n = parseFloat(v); return isFinite(n) ? n : NaN; };
function waste(o) {
  const e = num(o.electricity_use_kbtu) || 0, g = num(o.natural_gas_use_kbtu) || 0, s = num(o.energy_star_score);
  const cost = e * 0.293071 * 0.095 + g * 0.01 * 0.85;
  const f = Math.min(0.5, Math.max(0, (75 - s) / 100));
  return Math.round(cost * f * 0.8);
}
// model: block centre, tiers (bottom up), a short name; heights follow each tower's real storeys (0.9 per storey)
const MODEL = [
  { id: "103606", name: "Willis Tower", at: [-40, 0], tiers: [{ w: 26, d: 26, h: 52 }, { w: 18, d: 26, h: 22 }, { w: 18, d: 14, h: 16 }, { w: 10, d: 14, h: 8 }] },
  { id: "158184", name: "33 W Monroe", at: [0, 40], tiers: [{ w: 24, d: 18, h: 25 }] },
  { id: "103692", name: "333 S Wabash", at: [40, 40], tiers: [{ w: 18, d: 18, h: 40 }] },
  { id: "101801", name: "Michigan Plaza", at: [40, -40], tiers: [{ w: 24, d: 16, h: 26 }, { w: 16, d: 16, h: 16 }] },
  { id: "101707", name: "111 E Wacker", at: [0, -40], tiers: [{ w: 26, d: 14, h: 28 }] },
  { id: "101713", name: "Aon Center", at: [80, -40], tiers: [{ w: 20, d: 20, h: 74 }] },
  { id: "101715", name: "The Franklin", at: [-80, 0], tiers: [{ w: 22, d: 22, h: 38 }, { w: 16, d: 16, h: 14 }, { w: 9, d: 9, h: 6 }] },
].map((m) => {
  const o = byId.get(m.id);
  if (!o) throw new Error("missing " + m.id);
  return { ...m, score: num(o.energy_star_score), waste: waste(o), year: o.data_year };
});
console.log(MODEL.map((m) => `${m.name}: score ${m.score}, $${m.waste}`).join("\n"));
// a few low generic blocks fill the rest of the grid
const FILL = [[-80, -40, 18], [-80, 40, 12], [-40, 40, 16], [-40, -40, 22], [80, 0, 14], [80, 40, 10], [0, 0, 18], [40, 0, 12]];

const PLATE = { x: -122, y: -86, w: 236, d: 150, r: 9 };
const RAIL_Y = -74, RAIL_Z = 124, ARM_Z = 116;
const TOWERS = [-114, 106];

const C = setup([...k.boxCorners(PLATE, -15, 0), [TOWERS[0], RAIL_Y, RAIL_Z + 10], [TOWERS[1], RAIL_Y, RAIL_Z + 10]], { azimuth: 52, pad: 20 });
const { P, S, L, D, at, byDepth, depth } = C;

function table() {
  const out = [basePlate(C, PLATE, { h: 10, inset: 24, groove: 0 })];
  // the river along the west edge: a recessed channel with current lines running its full length
  const river = { x: PLATE.x + 6, y: PLATE.y + 6, w: 14, d: PLATE.d - 12, r: 2 };
  out.push(S(k.slabOf(river, -1.2, 1.2, P, 4), { tone: "lo", crease: "faint" }));
  const cur = [];
  for (const fx of [0.3, 0.55, 0.8]) cur.push(k.lineOnTop([river.x + river.w * fx, river.y], [river.x + river.w * fx, river.y + river.d], 0, P));
  out.push(L(cur.join(""), { tone: "faint" }));
  // city blocks: raised kerbs on a 40-unit street grid
  for (const bx of [-80, -40, 0, 40, 80]) for (const by of [-40, 0, 40]) {
    const blk = { x: bx - 16, y: by - 16, w: 32, d: 32, r: 2 };
    out.push(S(k.slabOf(blk, 0, 1, P, 3), { tone: "lo", crease: "none" }));
  }
  out.push(labelPlate(C, { x: 54, y: 66 - 12, w: 46, d: 8, r: 1 }));
  return out.join("");
}

function gantryBack() {
  const out = [];
  for (const tx of TOWERS) {
    const base = { x: tx - 7, y: RAIL_Y - 7, w: 14, d: 14, r: 2 };
    out.push(S(k.slabOf(base, 0, 5, P, 3, 0.5), { tone: "mid" }));
    out.push(screws(C, k.corners(base, 2.2).map(([x, y]) => [x, y, 5])));
    out.push(S(k.slabOf({ x: tx - 4, y: RAIL_Y - 4, w: 8, d: 8, r: 1.2 }, 5, RAIL_Z - 5, P, 3, 0.4), { tone: "mid", inner: L([30, 60, 90].map((z) => k.sideSeam({ x: tx - 4, y: RAIL_Y - 4, w: 8, d: 8, r: 1.2 }, z, P, 3)).join(""), { tone: "faint" }) }));
  }
  const rail = { x: TOWERS[0] - 6, y: RAIL_Y - 5, w: TOWERS[1] - TOWERS[0] + 12, d: 10, r: 1.6 };
  out.push(S(k.slabOf(rail, RAIL_Z, 6, P, 3, 0.5), { tone: "mid", inner: L(k.sideSeam(rail, RAIL_Z + 3, P, 3), { tone: "faint" }) }));
  const t = k.topTicks(rail.x + 6, rail.x + rail.w - 6, 4, 5, rail.y + rail.d - 0.1, RAIL_Z + 6, [1.4, 2.6], P, "x");
  // ticks hang from the rail's near edge, toward the inside
  out.push(L(k.topTicks(rail.x + 6, rail.x + rail.w - 6, 4, 5, rail.y, RAIL_Z + 6, [1.4, 2.6], P, "x").minor, { tone: "lo" }));
  void t;
  return out.join("");
}

/** The arm chunks and carriage, all built at carriage x = 0 and moved together in x. */
const ARM = { y0: RAIL_Y + 5, y1: 58, w: 7 };
const CHUNKS = 6;
function armChunk(i) {
  const len = (ARM.y1 - ARM.y0) / CHUNKS;
  const plan = { x: -ARM.w / 2, y: ARM.y0 + i * len, w: ARM.w, d: len + (i < CHUNKS - 1 ? 0.01 : 0), r: i === CHUNKS - 1 ? 1.6 : 0 };
  const joint = i > 0 ? screws(C, [[-2, plan.y + 1.2, ARM_Z + 4], [2, plan.y + 1.2, ARM_Z + 4]], 0.4) : "";
  return S(k.slabOf(plan, ARM_Z, 4, P, 3, 0.4), { tone: "mid", crease: "faint" }) + joint;
}
function carriage() {
  const plan = { x: -9, y: RAIL_Y - 8, w: 18, d: 16, r: 2 };
  return [S(k.slabOf(plan, RAIL_Z - 4, 16, P, 3, 0.6), { tone: "mid", inner: L(k.sideSeam(plan, RAIL_Z + 8, P, 3), { tone: "faint" }) }), screws(C, k.corners(plan, 2.2).map(([x, y]) => [x, y, RAIL_Z + 12]))].join("");
}
/** The trolley on the arm and its probe, built at (0, 0); the rod is rebuilt live. */
function trolley() {
  const plan = { x: -7, y: -6, w: 14, d: 12, r: 2 };
  return [
    S(k.slabOf(plan, ARM_Z - 6, 14, P, 3, 0.6), { tone: "hi", crease: "lo", inner: L(k.sideSeam(plan, ARM_Z + 4, P, 3), { tone: "faint" }) }),
    `<g data-lamp>${S(k.cylinder(0, 0, 2.4, ARM_Z + 8, 2.6, P, 18), { tone: "mid" })}</g>`,
  ].join("");
}

const buildings = MODEL.map((m, i) => {
  const b = modelBuilding(C, m.at[0], m.at[1], 1, m.tiers, { floor: 4, mast: m.name === "Willis Tower" || m.name === "Aon Center" });
  return { key: `b${i}`, depth: depth([m.at[0], m.at[1], 0]), svg: `<g data-building="${i}">${b.svg}</g>`, top: b.top };
});
const fills = FILL.map(([x, y, h], i) => {
  const b = modelBuilding(C, x, y, 1, [{ w: 20, d: 20, h }], { floor: 4, tone: "mid", mast: false, roofBox: i % 2 === 0 });
  return { key: `f${i}`, depth: depth([x, y, 0]), svg: b.svg };
});
const city = [...buildings, ...fills].sort((a, b) => a.depth - b.depth);

const first = MODEL[0];
const svg = k.figureSvg({
  width: C.width,
  height: C.height,
  label: "A survey gantry over a scale model of Chicago's Loop. Seven real office towers from the city's 2023 benchmarking data stand among lower blocks, with the river along the west edge. A carriage runs along a rail at the back, its arm reaches over the city, and a trolley on the arm lowers a probe onto each tower's roof in turn.",
  body: [
    table(),
    gantryBack(),
    ...city.map((c) => `<g data-item="${c.key}">${c.svg}</g>`),
    ...Array.from({ length: CHUNKS }, (_, i) => `<g data-item="a${i}" data-arm="${i}">${armChunk(i)}</g>`),
    `<g data-item="probe"><g data-part="rod"></g><g data-part="trolley">${trolley()}</g></g>`,
    `<g data-item="carriage" data-arm="c">${carriage()}</g>`,
  ],
});

emit("about", {
  svg,
  fig: "Fig 1",
  title: "Every building, read",
  hint: "Hover to pick a tower",
  readout: `${first.name} · $${(first.waste / 1e6).toFixed(1)}M waste`,
  caption: "",
  aria: { role: "slider", label: "Survey gantry: arrow keys move between towers" },
  data: {
    P, ARM, ARM_Z, CHUNKS,
    towers: MODEL.map((m, i) => ({ name: m.name, x: m.at[0], y: m.at[1], top: buildings[i].top, waste: m.waste, score: m.score })),
    items: Object.fromEntries([...city.map((c) => [c.key, c.depth])]),
  },
});
