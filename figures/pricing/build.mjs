// Fig: Pricing. A gearbox driven only by verified savings. The input gear is the month's verified
// savings; it drives the owner's gear (80%) and, through a pinion, Civic's gear (20%). A 36-tooth
// month wheel advances once per month; at 36 its cam lifts Civic's gear out of mesh, and from then
// on all of the savings go to the owner. No savings, no turn, no fee.
import { k, setup, basePlate, labelPlate, knob, screws, emit } from "../common.mjs";
import { GEARS, TOP, GEAR_H, LIFT, makeParts } from "./parts.mjs";

const PLATE = { x: -114, y: -66, w: 216, d: 122, r: 9 };
const BOX = { x: -94, y: -54, w: 180, d: 92, r: 6 };
const BOX_H = TOP;
const C = setup([...k.boxCorners(PLATE, -15, 0), [GEARS.input.x, GEARS.input.y, TOP + 30], [GEARS.civic.x, GEARS.civic.y - GEARS.civic.r - 8, GEARS.civic.z + GEAR_H + LIFT + 4]], { azimuth: 48, pad: 24 });
const { P, S, L, D, at, byDepth } = C;
const { gear, crank, monthWheel, pinion } = makeParts(P);

function bench() {
  const out = [basePlate(C, PLATE, { h: 11, inset: 24 })];
  out.push(labelPlate(C, { x: 30, y: 42, w: 48, d: 10, r: 1.2 }));
  return out.join("");
}

function housing() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BOX, 0, 1, P)}" style="filter:blur(5px)"/>`];
  out.push(S(k.slabOf(BOX, 0, BOX_H, P, 6, 1), { tone: "mid", inner: L(k.sideSeam(BOX, 5, P, 6), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(BOX, 3.6), TOP, P, 6), { tone: "faint" }));
  out.push(screws(C, k.corners(BOX, 2.4).map(([x, y]) => [x, y, TOP])));
  // bearing bosses under each gear
  for (const g of [GEARS.input, GEARS.owner, GEARS.month]) out.push(S(k.cylinder(g.x, g.y, 5.4, TOP, 1.6, P, 28), { tone: "mid" }));
  // Civic's stand-off: a bracket from the housing up to its gear's bearing
  const c = GEARS.civic;
  const br = { x: c.x - 4, y: c.y - c.r - 8, w: 8, d: 8, r: 1.6 };
  out.push(S(k.slabOf(br, TOP, c.z - 2 - TOP, P, 3, 0.5), { tone: "mid", inner: L(k.sideSeam(br, TOP + 4, P, 3), { tone: "faint" }) }));
  out.push(screws(C, [[c.x, br.y + 4, TOP + 0.01]]));
  return out.join("");
}

/** Civic's gear arm: from the bracket to the gear's hub, lifted with the gear. */
function civicArm() {
  const c = GEARS.civic;
  const arm = { x: c.x - 3, y: c.y - c.r - 6, w: 6, d: c.r + 6, r: 1.6 };
  return S(k.slabOf(arm, c.z - 2, 2, P, 3, 0.4), { tone: "mid" });
}

/** The pawl that steps the month wheel, fixed on the housing. */
function pawl() {
  const g = GEARS.month;
  const px = g.x - g.r - 6, py = g.y + 12;
  return [
    S(k.cylinder(px, py, 2.6, TOP, 6, P, 18), { tone: "mid" }),
    S(k.extrude([[px - 1.4, py - 1], [g.x - g.r + 1.6, g.y + 3], [g.x - g.r + 2.2, g.y + 5.4], [px + 1.4, py + 1.4]], TOP + 3.2, 1.6, P), { tone: "mid" }),
  ].join("");
}

const svg = k.figureSvg({
  width: C.width,
  height: C.height,
  label: "A gearbox on a bench, driven by a crank that stands for each month's verified savings. The crank's gear turns a large gear for the owner and, through a smaller gear, Civic's share, set at 20%. A 36-tooth month wheel steps once a month; after month 36 Civic's gear lifts out of mesh and every dollar of savings goes to the owner. With no savings the crank doesn't turn and nothing is paid.",
  body: [
    bench(),
    housing(),
    pawl(),
    `<g data-gear="month">${monthWheel(0)}</g>`,
    `<g data-gear="owner">${gear("owner", 0, { tone: "hi" })}</g>`,
    `<g data-gear="input">${gear("input", 0)}${pinion(0)}</g>`,
    `<g data-gear="civic">${civicArm()}${gear("civic", 0, { tone: "hi", lit: true })}</g>`,
    `<g data-gear="crank">${crank(0)}</g>`,
  ],
});

emit("pricing", {
  svg,
  fig: "Fig 5",
  title: "Paid from savings",
  hint: "Hover: no savings, no turn",
  readout: "Month 1 of 36",
  caption: "",
  aria: { role: "img", label: "Savings gearbox" },
  data: { P, GEARS, TOP, GEAR_H, LIFT },
});
