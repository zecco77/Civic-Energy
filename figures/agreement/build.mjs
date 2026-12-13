// Fig: Agreement. A desk embosser. The shared-savings agreement lies on the platen; the lever pulls
// down, the die presses the seal into the page, and the seal shows on the signed copy.
import { k, setup, labelPlate, knob, screws, emit } from "../common.mjs";
import * as G from "../kit/lathe.mjs";

const BASE = { x: -70, y: -34, w: 136, d: 64, r: 8 };
const BASE_H = 10;
const PAPER = { x: -60, y: -26, w: 98, d: 50, r: 0.6 }; // the agreement, on the press bed
const DIE = { x: 22, y: -1, r: 12 };
const FRAME_X = 48; // C-frame spine
const HEAD_Z = 40; // underside of the head
const PIVOT = [FRAME_X + 4, -3, HEAD_Z + 16];

const C = setup([...k.boxCorners({ x: -76, y: -40, w: 148, d: 86, r: 6 }, -2, BASE_H), [PIVOT[0] - 50, -3, PIVOT[2] + 34], [FRAME_X + 10, -3, HEAD_Z + 22]], { azimuth: 50, pad: 22 });
const { P, S, L, D, at, byDepth } = C;

function desk() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, 0, 1, P)}" style="filter:blur(8px)"/>`];
  // a leather blotter under everything
  const blot = { x: -80, y: -44, w: 156, d: 96, r: 4 };
  out.push(S(k.slabOf(blot, -1.2, 1.2, P, 4), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(blot, 3.4), 0, P, 4), { tone: "faint" }));
  // the pen beside the page
  const F = G.frameAlong([-62, 46, 2.4], [0.99, -0.12, 0]);
  out.push(S(G.solidOf([[0, 0.2], [4, 2.2, 1], [6, 2.4], [40, 2.4], [40.5, 2.2], [42, 2.2]], F, P), { tone: "mid" }));
  out.push(S(G.disc(30, 34, 2.6, F, P), { tone: "hi", crease: "lo" }));
  return out.join("");
}

function press() {
  const out = [];
  out.push(S(k.slabOf(BASE, 0, BASE_H, P, 8, 1), { tone: "mid", inner: L(k.sideSeam(BASE, 4, P, 8), { tone: "faint" }) }));
  out.push(screws(C, k.corners(BASE, 5).map(([x, y]) => [x, y, BASE_H])));
  // the agreement: two sheets, the top one ruled, a signature line and the owner's signature
  for (const [dx, dy, a] of [[3, 3, 0.4], [0, 0, 1]]) {
    const pl = { ...PAPER, x: PAPER.x + dx, y: PAPER.y + dy };
    out.push(S(k.slabOf(pl, BASE_H, 0.5, P, 2), { tone: a === 1 ? "hi" : "mid", crease: "none" }));
  }
  const rules = [];
  rules.push(k.lineOnTop([PAPER.x + 6, PAPER.y + 7], [PAPER.x + 34, PAPER.y + 7], BASE_H + 0.5, P));
  for (let r = 0; r < 6; r++) rules.push(k.lineOnTop([PAPER.x + 6, PAPER.y + 13 + r * 4], [PAPER.x + PAPER.w - 8 - (r % 3) * 9, PAPER.y + 13 + r * 4], BASE_H + 0.5, P));
  out.push(L(rules.join(""), { tone: "lo", free: true }));
  out.push(L(k.lineOnTop([PAPER.x + 6, PAPER.y + 42], [PAPER.x + 32, PAPER.y + 42], BASE_H + 0.5, P), { tone: "mid", free: true }));
  const sig = [];
  for (let i = 0; i <= 40; i++) { const u = i / 40; sig.push([PAPER.x + 7 + u * 22, PAPER.y + 40 - Math.sin(u * 19) * 1.6 * (1 - u * 0.5) - Math.sin(u * 4) * 1.2]); }
  out.push(L(k.onTop(sig, BASE_H + 0.5, P), { tone: "hi", free: true }));
  // C-frame: spine up the back, head over the die
  const spine = { x: FRAME_X - 4, y: -14, w: 14, d: 22, r: 3 };
  out.push(S(k.slabOf(spine, BASE_H, HEAD_Z + 14 - BASE_H, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(spine, HEAD_Z - 6, P, 4), { tone: "faint" }) }));
  return out.join("");
}

/** The head: built in place; the die stem below it moves with the lever. */
function head() {
  const plan = { x: DIE.x - 10, y: -14, w: FRAME_X + 10 - (DIE.x - 10), d: 22, r: 4 };
  return [
    S(k.slabOf(plan, HEAD_Z, 14, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(plan, HEAD_Z + 5, P, 4), { tone: "faint" }) }),
    S(k.cylinder(DIE.x, DIE.y, 6, HEAD_Z - 4, 4, P, 28), { tone: "mid" }),
    // pivot boss on the +y face
    S(G.disc(0, 3, 5, G.frameAlong([PIVOT[0], 8, PIVOT[2]], [0, 1, 0]), P), { tone: "mid" }),
    screws(C, [[plan.x + 4, plan.y + 4, HEAD_Z + 14], [plan.x + plan.w - 4, plan.y + 4, HEAD_Z + 14]]),
  ].join("");
}

/** The die, built with its face at z = 0. */
function die() {
  return [
    S(k.cylinder(DIE.x, DIE.y, DIE.r, 0, 4, P, 56, 0.6), { tone: "hi", crease: "lo", lit: true }),
    S(k.cylinder(DIE.x, DIE.y, 4, 4, 22, P, 24), { tone: "mid", crease: "none" }),
  ].join("");
}

const DIE_UP = 22; // face height at rest: the stem top stays inside the head
const DIE_DOWN = BASE_H + 0.6;

const svg = k.figureSvg({
  width: C.width,
  height: C.height,
  label: "A desk embosser beside the signed shared-savings agreement. The page's tongue rests on the press's anvil; the lever on the head pulls down, the die presses the seal into the page, and the seal shows on the signed copy.",
  body: [
    desk(),
    press(),
    `<g data-part="seal"></g>`,
    `<g data-part="die" transform="${k.translateAlong(P, [0, 0, DIE_UP])}">${die()}</g>`,
    head(),
    `<g data-part="lever"></g>`,
  ],
});

emit("agreement", {
  svg,
  fig: "Fig 8",
  title: "Sealed in writing",
  hint: "Hover to pause",
  readout: "Owner signs",
  caption: "",
  aria: { role: "img", label: "Embosser sealing the agreement" },
  data: { P, DIE, DIE_UP, DIE_DOWN, PIVOT, BASE_H, TONGUE_Z: BASE_H + 0.5 },
});
