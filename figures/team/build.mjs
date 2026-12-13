// Fig: Team. A survey tripod: three legs, one instrument. Each leg is a co-founder; the theodolite
// turns to sight along the leg whose name is shown.
import { k, setup, labelPlate, screws, knob, emit } from "../common.mjs";
import * as G from "../kit/lathe.mjs";
import { makeHead, HEAD_Z, BASE_TOP } from "./parts.mjs";

const FOUNDERS = [
  { name: "Zalak Patel", role: "CEO" },
  { name: "Arushi Malhotra", role: "COO" },
  { name: "Sameed Iqbal", role: "CTO" },
];
const SPREAD = 50;
const ANG = [0, (Math.PI * 2) / 3, (-Math.PI * 2) / 3]; // leg directions on the floor, none pointing at the viewer
const GROUND = { x: -66, y: -66, w: 132, d: 132, r: 10 };

const C = setup([...k.boxCorners(GROUND, -4, 0), [0, 0, BASE_TOP + 34]], { azimuth: 45, pad: 18, elevation: 30 });
const { P, S, L, D, at, byDepth, depth } = C;
const head = makeHead(P);

function ground() {
  const out = [`<path class="iso-halo" d="${k.haloOf(GROUND, -4, 1, P)}" style="filter:blur(8px)"/>`];
  out.push(S(k.slabOf(GROUND, -4, 4, P, 8, 0.8), { tone: "mid", inner: L(k.sideSeam(GROUND, -2, P, 8), { tone: "faint" }) }));
  // the survey mark under the tripod: a brass disc set in the ground, with a cross
  out.push(S(k.cylinder(0, 0, 4, 0, 0.6, P, 24), { tone: "hi", crease: "lo" }));
  out.push(L(k.lineOnTop([-4, 0], [4, 0], 0.6, P) + k.lineOnTop([0, -4], [0, 4], 0.6, P), { tone: "mid" }));
  // a plumb line from the head down to the mark, ending on the bob
  out.push(L(k.segment([0, 0, HEAD_Z - 2], [0, 0, 6], P), { tone: "lo" }));
  out.push(S(G.solidOf([[0, 0.01], [3, 1.6, 1], [5, 1.8], [6, 1]], G.frameAlong([0, 0, 1.2], [0, 0, 1]), P), { tone: "hi", crease: "lo" }));
  out.push(labelPlate(C, { x: 20, y: 48, w: 34, d: 9, r: 1 }));
  // soft shadows where the spikes meet the ground
  for (const a of ANG) out.push(`<path class="iso-halo" d="${k.haloOf({ x: Math.cos(a) * SPREAD - 4, y: Math.sin(a) * SPREAD - 4, w: 8, d: 8, r: 4 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`);
  return out.join("");
}

/** One leg from the head's hinge out to its foot spike. */
function leg(i) {
  const a = ANG[i];
  const top = [Math.cos(a) * 8, Math.sin(a) * 8, HEAD_Z - 3];
  const foot = [Math.cos(a) * SPREAD, Math.sin(a) * SPREAD, 2];
  const dir = G.unit3(G.sub3(foot, top));
  const len = G.len3(G.sub3(foot, top));
  const F = G.frameAlong(top, dir);
  const out = [];
  out.push(S(G.disc(0, len * 0.55, 2.6, F, P), { tone: "hi", crease: "lo", inner: L(G.arcOf(F, len * 0.3, 2.6, P), { tone: "faint" }) }));
  out.push(S(G.disc(len * 0.55 - 1, len * 0.55 + 3, 3.4, F, P), { tone: "mid" }));
  out.push(S(G.disc(len * 0.55 + 3, len - 4, 1.9, F, P), { tone: "hi", crease: "lo" }));
  out.push(S(G.solidOf([[len - 4, 1.9], [len - 2, 2.2], [len + 2, 0.2]], F, P), { tone: "mid" }));
  // the clamp's wing screw
  const w = G.pointOf(F, len * 0.55 + 1, 3.4, Math.PI / 2);
  out.push(S(k.cylinder(w[0], w[1], 1.2, w[2] - 1, 2.4, P, 12), { tone: "mid" }));
  return { svg: out.join(""), depth: depth([(top[0] + foot[0]) / 2, (top[1] + foot[1]) / 2, 30]) };
}

function headBase() {
  const out = [];
  // the tripod head plate and its three hinge lugs
  out.push(S(k.cylinder(0, 0, 11, HEAD_Z - 4, 4, P, 56, 0.6), { tone: "mid", inner: L(k.sideArc(0, 0, 11, HEAD_Z - 2, P, 32), { tone: "faint" }) }));
  // levelling base: a triangular plate with three foot screws
  const tri = ANG.map((a) => [Math.cos(a + Math.PI) * 10, Math.sin(a + Math.PI) * 10]);
  out.push(S(k.extrude(tri, HEAD_Z, 2.4, P), { tone: "mid" }));
  for (const [x, y] of byDepth(tri)) out.push(knob(C, x * 0.8, y * 0.8, 2.4, HEAD_Z + 2.4, 3, 0));
  out.push(S(k.cylinder(0, 0, 7, HEAD_Z + 2.4, BASE_TOP - HEAD_Z - 2.4, P, 40, 0.5), { tone: "mid" }));
  const t = k.radialTicks(0, 0, 7, 36, 9, BASE_TOP, [0.8, 1.6], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  return out.join("");
}

const legs = ANG.map((_, i) => ({ i, ...leg(i) })).sort((a, b) => a.depth - b.depth);
const svg = k.figureSvg({
  width: C.width,
  height: C.height,
  label: "A survey tripod standing over a brass mark, a plumb bob hanging from its head. Three legs carry one theodolite; each leg stands for one of Civic Energy's three co-founders, and the telescope turns to sight along the leg whose name is shown.",
  body: [
    ground(),
    ...legs.map((l) => `<g data-leg="${l.i}">${l.svg}</g>`),
    headBase(),
    `<g data-part="head">${head(ANG[0])}</g>`,
  ],
});

emit("team", {
  svg,
  fig: "Fig 11",
  title: "Three legs, one instrument",
  hint: "Hover to turn the sight",
  readout: `${FOUNDERS[0].name} · ${FOUNDERS[0].role}`,
  caption: "",
  aria: { role: "slider", label: "Tripod: arrow keys turn to each co-founder" },
  data: { P, ANG, FOUNDERS },
});
