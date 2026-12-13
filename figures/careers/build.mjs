// Fig: Careers. A drafting board with three sheets taped down, one per future role: a building
// section (energy engineering), a network of contractors (partnerships) and a dashboard layout
// (product). A parallel rule rides two cords across the board and the set square slides along it to
// whichever sheet is being drawn.
import { k, setup, labelPlate, screws, emit } from "../common.mjs";
import * as G from "../kit/lathe.mjs";

const BOARD = { x: -96, y: -60, w: 192, d: 116, r: 4 };
const BOARD_Z = 14, BOARD_H = 5;
const TOP = BOARD_Z + BOARD_H;
const SHEETS = [
  { x: -84, y: -48, w: 52, d: 66 },
  { x: -24, y: -48, w: 52, d: 66 },
  { x: 36, y: -48, w: 52, d: 66 },
];
const RULE = { x: BOARD.x + 4, w: BOARD.w - 8, d: 7 };
const RULE_Y = [26, 30, 34]; // rule's y when working each sheet (it rests just below the sheets)
const ROLES = ["Building energy engineering", "Contractor partnerships", "Product"];

const C = setup([...k.boxCorners(BOARD, 0, TOP), [BOARD.x, BOARD.y, TOP + 12]], { azimuth: 40, pad: 22, elevation: 34 });
const { P, S, L, D, at, byDepth } = C;

function table() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BOARD, 0, 1, P)}" style="filter:blur(8px)"/>`];
  // trestle feet and the board
  for (const fx of [BOARD.x + 18, BOARD.x + BOARD.w - 26]) {
    const ft = { x: fx, y: BOARD.y + 8, w: 8, d: BOARD.d - 16, r: 2 };
    out.push(S(k.slabOf(ft, 0, 4, P, 3, 0.5), { tone: "mid" }));
    out.push(S(k.slabOf({ x: fx + 1, y: BOARD.y + BOARD.d / 2 - 4, w: 6, d: 8, r: 1.2 }, 4, BOARD_Z - 4, P, 3, 0.4), { tone: "mid" }));
  }
  out.push(S(k.slabOf(BOARD, BOARD_Z, BOARD_H, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(BOARD, BOARD_Z + 2, P, 4), { tone: "faint" }) }));
  // cord pulleys at the four corners and the cords along both sides
  const pul = k.corners(BOARD, 4);
  for (const [x, y] of pul) out.push(S(k.cylinder(x, y, 2.4, TOP, 2, P, 18), { tone: "mid" }), L(k.ring(x, y, 1, TOP + 2, P, 12), { tone: "lo" }));
  out.push(L(k.lineOnTop(pul[0], pul[3], TOP + 1, P) + k.lineOnTop(pul[1], pul[2], TOP + 1, P), { tone: "mid" }));
  out.push(labelPlate(C, { x: BOARD.x + BOARD.w - 48, y: BOARD.y + BOARD.d - 13, w: 40, d: 8, r: 1 }, TOP));
  return out.join("");
}

function sheet(i) {
  const s = SHEETS[i];
  const out = [S(k.slabOf({ ...s, r: 0.4 }, TOP, 0.3, P, 2), { tone: "hi", crease: "none" })];
  const z = TOP + 0.3;
  // drafting tape at the corners
  for (const [x, y] of k.corners(s, 0)) out.push(S(k.slabOf({ x: x - 3, y: y - 2, w: 6, d: 4, r: 0.3 }, z, 0.2, P, 2), { tone: "lo", crease: "none" }));
  // border with a title block, closed
  out.push(L(k.planOutline({ x: s.x + 3, y: s.y + 3, w: s.w - 6, d: s.d - 6, r: 0 }, z, P, 2), { tone: "lo" }));
  out.push(L(k.planOutline({ x: s.x + s.w - 21, y: s.y + s.d - 11, w: 18, d: 8, r: 0 }, z, P, 2), { tone: "lo" }));
  const art = [];
  if (i === 0) {
    // building section: a tower with floor lines, edge to edge inside its walls, and a ground line
    const b = { x: s.x + 12, y: s.y + 10, w: 26, d: 42 };
    art.push(k.planOutline({ ...b, r: 0 }, z, P, 2));
    for (let f = 1; f < 7; f++) art.push(k.lineOnTop([b.x, b.y + f * 6], [b.x + b.w, b.y + f * 6], z, P));
    art.push(k.lineOnTop([s.x + 3, b.y + b.d], [s.x + s.w - 3, b.y + b.d], z, P));
  } else if (i === 1) {
    // contractor network: nodes joined by lines that end on them
    const n = [[0.3, 0.2], [0.7, 0.18], [0.5, 0.42], [0.22, 0.6], [0.78, 0.58], [0.5, 0.76]].map(([u, v]) => [s.x + s.w * u, s.y + s.d * v]);
    const e = [[0, 2], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5], [0, 1]];
    for (const [a, b] of e) art.push(k.lineOnTop(n[a], n[b], z, P));
    for (const [x, y] of n) art.push(k.ring(x, y, 2.2, z, P, 16));
  } else {
    // dashboard layout: a header bar, four tiles, a chart frame with its bars on a baseline
    art.push(k.planOutline({ x: s.x + 7, y: s.y + 8, w: s.w - 14, d: 5, r: 0 }, z, P, 2));
    for (let t = 0; t < 4; t++) art.push(k.planOutline({ x: s.x + 7 + t * 9.6, y: s.y + 16, w: 8, d: 8, r: 0 }, z, P, 2));
    const ch = { x: s.x + 7, y: s.y + 28, w: s.w - 14, d: 22, r: 0 };
    art.push(k.planOutline(ch, z, P, 2));
    const bars = [];
    for (let b = 0; b < 7; b++) { const x = ch.x + 4 + b * 5; bars.push(k.lineOnTop([x, ch.y + ch.d], [x, ch.y + ch.d - [8, 12, 10, 15, 9, 13, 17][b]], z, P)); }
    out.push(L(bars.join(""), { tone: "mid", free: "end" }));
  }
  out.push(L(art.join(""), { tone: "mid" }));
  return out.join("");
}

/** The parallel rule, built at y = 0 (its near edge); clamps ride the cords at both ends. */
function rule() {
  const plan = { x: RULE.x, y: -RULE.d, w: RULE.w, d: RULE.d, r: 1 };
  const out = [S(k.slabOf(plan, TOP + 0.6, 2.2, P, 3, 0.5), { tone: "mid", inner: L(k.sideSeam(plan, TOP + 1.6, P, 3), { tone: "faint" }) })];
  const t = k.topTicks(plan.x + 8, plan.x + plan.w - 8, 3, 5, -0.1 - 0.0, TOP + 2.8, [1.2, 2.4], P, "x");
  // ticks hang from the rule's near edge inward
  const ticks = k.topTicks(plan.x + 8, plan.x + plan.w - 8, 3, 5, -2.6, TOP + 2.8, [1.2, 2.4], P, "x");
  void t;
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(S(k.slabOf({ x: plan.x - 2, y: -RULE.d - 1, w: 6, d: RULE.d + 2, r: 1 }, TOP + 0.4, 4, P, 2, 0.4), { tone: "mid" }));
  out.push(S(k.slabOf({ x: plan.x + plan.w - 4, y: -RULE.d - 1, w: 6, d: RULE.d + 2, r: 1 }, TOP + 0.4, 4, P, 2, 0.4), { tone: "mid" }));
  return out.join("");
}

/** The set square, built at x = 0 resting on the rule's far edge (y = -RULE.d). */
function square() {
  const y0 = -RULE.d - 0.2;
  const tri = [[0, y0], [26, y0], [0, y0 - 34]];
  const z = TOP + 2.8;
  const out = [S(k.extrude(tri, z, 1.2, P), { tone: "hi", crease: "lo", lit: true })];
  const inner = [[5, y0 - 4], [15, y0 - 4], [5, y0 - 17]];
  out.push(L(k.onTop(inner, z + 1.2, P, true), { tone: "lit" }));
  return out.join("");
}

const svg = k.figureSvg({
  width: C.width,
  height: C.height,
  label: "A drafting board with three sheets taped down: a building section, a network of contractors and a dashboard layout, one for each role Civic will hire first. A parallel rule rides cords across the board and a set square slides along it to the sheet being drawn.",
  body: [
    table(),
    ...SHEETS.map((_, i) => sheet(i)),
    `<g data-part="rule" transform="${k.translateAlong(P, [0, RULE_Y[0], 0])}">${rule()}<g data-part="square">${square()}</g></g>`,
  ],
});

emit("careers", {
  svg,
  fig: "Fig 10",
  title: "First roles",
  hint: "Hover to move the square",
  readout: ROLES[0],
  caption: "",
  aria: { role: "slider", label: "Drafting board: arrow keys move between the roles" },
  data: { P, ROLES, RULE_Y, SQX: SHEETS.map((s) => s.x + s.w / 2 - 13) },
});
