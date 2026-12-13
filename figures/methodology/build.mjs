// Fig: Methodology. A comparator whose cam is the waste formula.
// waste share = clamp((75 - score) / 100, 0, 0.5). The cam rides on a carriage: flat and low for
// scores of 75 and up (no waste), a ramp from 75 down to 25 (each point below 75 adds 1%), flat and
// high below 25 (capped at 50%). A dial gauge's plunger rides the cam at a fixed index, so the
// carriage's position is the ENERGY STAR score and the needle reads the waste share.
import { k, setup, basePlate, ruler, labelPlate, knob, screws, emit } from "../common.mjs";
import * as G from "../kit/lathe.mjs";

const PLATE = { x: -176, y: -58, w: 352, d: 116, r: 9 };
const RAILS = [-14, 10];
const RAIL_X = [-166, 166];
const PER = 1.4; // world units per score point
const CAM_L = 100 * PER; // u from 0 (score 100) to 100 (score 0)
const CAR = { x: -CAM_L / 2 - 14, y: -22, w: CAM_L + 28, d: 40, r: 3 };
const CAR_Z = 3, CAR_TOP = 9;
const CAM_Y = [-10, 6]; // cam spans these y
const LOW = 6, RISE = 20; // cam height at 0% and the extra for 50%
const camH = (score) => LOW + (Math.min(0.5, Math.max(0, (75 - score) / 100)) / 0.5) * RISE;
const camX = (score) => -CAM_L / 2 + (100 - score) * PER; // carriage-local x of a score
const shift = (score) => -camX(score); // carriage offset that puts this score under the plunger (world x = 0)
const POST = [0, -44];
const ARM_Z = 92, ARM_H = 5;
const DIAL = { x: 0, y: 0, R: 17, z: 80, h: 8 };
const DIAL_TOP = DIAL.z + DIAL.h;
const TIP_R = 2.4;
const SCORES = [{ s: 32, name: "Willis Tower" }, { s: 70, name: "One North Franklin" }, { s: 90, name: "an efficient office" }, { s: 15, name: "a low scorer" }];

const C = setup(
  [...k.boxCorners(PLATE, -15, 0), [POST[0], POST[1] - 14, ARM_Z + ARM_H + 18], [DIAL.x + DIAL.R, 0, DIAL_TOP], [RAIL_X[1] + 10, RAILS[1], 0]],
  { azimuth: 58, pad: 22 },
);
const { P, S, L, D, at, byDepth } = C;

function bench() {
  const out = [basePlate(C, PLATE, { h: 11, inset: 26 })];
  out.push(labelPlate(C, { x: -150, y: 34, w: 46, d: 12, r: 1.2 }));
  // a fixed index plate in front of the rails marks where the plunger reads
  const idx = { x: -6, y: 26, w: 12, d: 14, r: 1.6 };
  out.push(S(k.slabOf(idx, 0, 4, P, 3, 0.5), { tone: "mid" }));
  out.push(L(k.lineOnTop([0, idx.y], [0, idx.y + idx.d], 4, P), { tone: "hi" }));
  out.push(screws(C, [[-3.6, idx.y + idx.d - 3, 4], [3.6, idx.y + idx.d - 3, 4]]));
  return out.join("");
}

function rails() {
  const out = [];
  for (const y of RAILS) {
    out.push(S(k.slabOf({ x: RAIL_X[0], y, w: RAIL_X[1] - RAIL_X[0], d: 4, r: 1 }, 0, 3, P, 3, 0.4), { tone: "mid" }));
    out.push(D([RAIL_X[0] + 8, -80, 0, 80, RAIL_X[1] - 8].map((x) => at([x, y + 2, 3])), { size: 0.4 }));
  }
  for (const x of [RAIL_X[0] - 6, RAIL_X[1] + 1]) {
    out.push(S(k.slabOf({ x, y: RAILS[0] - 4, w: 5, d: RAILS[1] - RAILS[0] + 12, r: 1.2 }, 0, 8, P, 3, 0.5), { tone: "mid" }));
    out.push(D([at([x + 2.5, RAILS[0] - 1, 8]), at([x + 2.5, RAILS[1] + 5, 8])], { size: 0.45 }));
  }
  return out.join("");
}

function stand() {
  const out = [];
  const [px, py] = POST;
  const base = { x: px - 14, y: py - 12, w: 28, d: 24, r: 3 };
  out.push(`<path class="iso-halo" d="${k.haloOf(base, 0, 1, P)}" style="filter:blur(4px)"/>`);
  out.push(S(k.slabOf(base, 0, 10, P, 6, 0.8), { tone: "mid" }));
  out.push(S(k.slabOf(k.insetPlan(base, 0.8), 10, 10, P, 6, 0.8), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(base, 3), 20, P), { tone: "faint" }));
  out.push(knob(C, px + 5, py + 5, 5, 20, 3.6, 0.4));
  out.push(S(k.cylinder(px, py, 5, 20, 4, P, 28), { tone: "mid" }));
  out.push(S(k.cylinder(px, py, 3.2, 24, ARM_Z - 6 - 24, P, 28), { tone: "mid", crease: "none", inner: L([46, 66].map((z) => k.sideArc(px, py, 3.2, z, P, 16)).join(""), { tone: "faint" }) }));
  const clamp = { x: px - 7, y: py - 7, w: 14, d: 14, r: 2.5 };
  out.push(S(k.slabOf(clamp, ARM_Z - 6, ARM_H + 12, P, 4, 0.6), { tone: "mid" }));
  out.push(S(k.cylinder(px, py, 3.2, ARM_Z + ARM_H + 6, 10, P, 28), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(px, py, 3.8, ARM_Z + ARM_H + 16, 2, P, 28), { tone: "mid" }));
  // one arm straight from the clamp to the dial's lug
  const arm = { x: -3, y: py + 7 - 4, w: 6, d: -DIAL.R - 5 - (py + 3), r: 2 };
  out.push(S(k.slabOf(arm, ARM_Z, ARM_H, P, 3, 0.5), { tone: "mid" }));
  out.push(screws(C, [[0, arm.y + 5, ARM_Z + ARM_H], [0, arm.y + arm.d - 4, ARM_Z + ARM_H]]));
  // thumb screw on the clamp's +x face
  const tx = clamp.x + clamp.w;
  out.push(S(k.slabOf({ x: tx, y: py - 1.4, w: 3, d: 2.8, r: 0.8 }, ARM_Z + 1, 4, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(tx + 4.4, py, 2.6, ARM_Z, 6, P, 20), { tone: "mid" }));
  out.push(L(k.knurl(tx + 4.4, py, 2.6, ARM_Z, ARM_Z + 6, 18, P), { tone: "lo" }));
  return out.join("");
}

function carriage() {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(CAR, 3), CAR_Z, 0.1, P)}" style="filter:blur(4px)"/>`];
  out.push(S(k.slabOf(CAR, CAR_Z, CAR_TOP - CAR_Z, P, 5, 0.6), { tone: "mid", inner: L(k.sideSeam(CAR, CAR_Z + 2.4, P, 5), { tone: "faint" }) }));
  // bushings at the corners
  for (const [x, y] of byDepth(k.corners(CAR, 6))) {
    out.push(S(k.slabOf({ x: x - 4, y: y - 4, w: 8, d: 8, r: 1.4 }, CAR_TOP, 2.6, P, 3, 0.4), { tone: "mid" }));
    out.push(D([at([x, y, CAR_TOP + 2.6])], { size: 0.45 }));
  }
  // the cam: low flat (score 100..75), then the ramp and high flat (75..0), as two convex prisms
  const F = G.frameOf([0, CAM_Y[0], CAR_TOP], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  const x0 = camX(100), x75 = camX(75), x25 = camX(25), x0s = camX(0);
  const low = G.prismOf(F, [[x0, 0], [x75, 0], [x75, LOW], [x0, LOW]], 0, CAM_Y[1] - CAM_Y[0], P);
  const ramp = G.prismOf(F, [[x75, 0], [x0s, 0], [x0s, LOW + RISE], [x25, LOW + RISE], [x75, LOW]], 0, CAM_Y[1] - CAM_Y[0], P);
  out.push(S(low, { tone: "hi", crease: "lo" }));
  out.push(S(ramp, { tone: "hi", crease: "lo" }));
  // score scale along the carriage's front edge: ticks every 2 points, a major every 10
  const strip = { x: x0 - 2, y: CAR.y + CAR.d - 9, w: CAM_L + 4, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, CAR_TOP, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const tm = [], tM = [];
  for (let s = 0; s <= 100; s += 2) (s % 10 === 0 ? tM : tm).push(k.lineOnTop([camX(s), strip.y], [camX(s), strip.y + (s % 10 === 0 ? 4 : 2.2)], CAR_TOP + 0.6, P));
  out.push(L(tm.join(""), { tone: "lo" }), L(tM.join(""), { tone: "mid" }));
  // the 75 target: a small upright flag pin on the scale
  out.push(S(k.cylinder(camX(75), strip.y + 5.2, 1, CAR_TOP + 0.6, 7, P, 12), { tone: "hi", crease: "none" }));
  out.push(S(k.slabOf({ x: camX(75), y: strip.y + 4.7, w: 5, d: 1, r: 0.2 }, CAR_TOP + 4.6, 3, P, 2), { tone: "hi" }));
  out.push(k.faceTextSvg(k.topMatrix([camX(75) + 2, strip.y + 0.6], CAR_TOP + 0.6, P, "x"), "75", { size: 2.6, tone: "lo" }));
  // handle on the near face
  const hx = CAR.x + CAR.w - 12, hy = CAR.y + CAR.d;
  out.push(S(k.slabOf({ x: hx - 2, y: hy - 1, w: 4, d: 4, r: 1 }, CAR_Z + 1, 3, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(hx, hy + 4, 3, CAR_Z, 5, P, 20), { tone: "mid" }));
  out.push(L(k.knurl(hx, hy + 4, 3, CAR_Z, CAR_Z + 5, 18, P), { tone: "lo" }));
  return out.join("");
}

function plunger() {
  // built with its tip at z = 0
  return [
    S(k.cylinder(0, 0, TIP_R, 0, 2.2, P, 20), { tone: "hi", lit: true }),
    S(k.cylinder(0, 0, 1.3, 2.2, 48, P, 16), { tone: "hi", crease: "none", lit: true }),
  ].join("");
}

function dial() {
  const out = [];
  const { x, y, R, z, h } = DIAL;
  out.push(S(k.cylinder(x, y, 2.8, z - 18, 18, P, 20), { tone: "mid", inner: L(k.sideArc(x, y, 2.8, z - 12, P, 12), { tone: "faint" }) }));
  out.push(S(k.slabOf({ x: -3.5, y: -R - 6, w: 7, d: 8, r: 1.5 }, z + 1, ARM_Z - z - 1, P, 3, 0.4), { tone: "mid" }));
  out.push(S(k.cylinder(x, y, R, z, h, P, 64, 0.8), { tone: "hi", crease: "lo", inner: L(k.sideArc(x, y, R, z + h - 3, P, 40), { tone: "faint" }) }));
  out.push(L(k.knurl(x, y, R, z + h - 3, z + h, 80, P, 0.3), { tone: "lo" }));
  out.push(L(k.ring(x, y, R - 2, z + h, P, 64), { tone: "lo" }));
  const t = k.radialTicks(x, y, R - 2.8, 50, 5, z + h, [1.2, 2.6], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(L(k.ring(x, y, 1.5, z + h, P, 16), { tone: "mid" }));
  out.push(k.faceTextSvg(k.topMatrix([x, y + 8], z + h, P, "x"), "% WASTE", { size: 2.1, tone: "lo", anchor: "middle" }));
  // crown
  out.push(S(k.slabOf({ x: x + R - 1, y: -2.4, w: 5, d: 4.8, r: 1.2 }, z + 2, 4, P, 3), { tone: "mid" }));
  out.push(S(k.slabOf({ x: x + R + 3.6, y: -3, w: 2.6, d: 6, r: 1.2 }, z + 1.4, 5.4, P, 3), { tone: "mid" }));
  return out.join("");
}

const needleAt = (waste) => {
  const a = (waste / 0.5) * Math.PI * 2 * 0.999;
  const { x, y, R, z, h } = DIAL;
  return k.lineOnTop([x - Math.sin(a) * 3, y + Math.cos(a) * 3], [x + Math.sin(a) * (R - 3.6), y - Math.cos(a) * (R - 3.6)], z + h + 0.2, P);
};

const first = SCORES[0].s;
const svg = k.figureSvg({
  width: C.width,
  height: C.height,
  label: "A comparator on a bench. A carriage slides along two rails carrying a cam shaped like the waste formula: flat for ENERGY STAR scores of 75 and up, a ramp from 75 down to 25, and flat again below 25. A dial gauge's plunger rides the cam at a fixed index, so the score under the index sets how far the plunger rises and the needle reads the share of energy counted as waste.",
  body: [
    bench(),
    stand(),
    rails(),
    `<g data-part="carriage" transform="${k.translateAlong(P, [shift(first), 0, 0])}">${carriage()}</g>`,
    `<g data-part="plunger" transform="${k.translateAlong(P, [0, 0, CAR_TOP + camH(first)])}">${plunger()}</g>`,
    dial(),
    `<path data-part="needle" class="iso-line" data-tone="lit" data-free="start" d="${needleAt(Math.min(0.5, Math.max(0, (75 - first) / 100)))}" style="stroke-width:1.1"/>`,
  ],
});

emit("methodology", {
  svg,
  fig: "Fig 3",
  title: "Score to waste",
  hint: "Hover to set a score",
  readout: "Score 32 · 43% waste",
  caption: "",
  aria: { role: "slider", label: "Comparator: arrow keys change the ENERGY STAR score" },
  data: { P, PER, CAM_L, CAR_TOP, LOW, RISE, DIAL, SCORES },
});
