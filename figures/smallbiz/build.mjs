// Fig: Small business and home. An adding machine: the four numbers the page asks for are keyed in,
// the crank pulls each one onto the paper tape, and the last line is the estimate. It runs the page's
// own rule: yearly bills = (electric + gas) x 12, waste = 15-25% of that for buildings before 1980.
import { k, setup, labelPlate, screws, emit } from "../common.mjs";
import * as G from "../kit/lathe.mjs";

const BODY = { x: -48, y: -40, w: 96, d: 80, r: 8 };
const BODY_H = 20;
const DECK = { x: -40, y: -6, w: 62, d: 40, r: 3 }; // keypad well
const KEY_R = 3.6;
const KEYS = []; // 3 x 4 digit keys
for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) KEYS.push([DECK.x + 9 + c * 11, DECK.y + 6 + r * 9.4]);
const FN = [[DECK.x + 47, DECK.y + 8], [DECK.x + 47, DECK.y + 19], [DECK.x + 47, DECK.y + 31]]; // tall function keys
const ROLL = { x: -10, y: -30, r: 8, w: 30 }; // paper roll on brackets at the back
const TAPE = { x: ROLL.x - 12, w: 24, y: -22, base: BODY_H + 2 };
const CRANK = { x: BODY.x + BODY.w + 2, y: 6, z: 12 };

const C = setup([...k.boxCorners(BODY, -4, BODY_H), [TAPE.x, TAPE.y, BODY_H + 70], [TAPE.x + TAPE.w, TAPE.y, BODY_H + 70], [CRANK.x + 6, CRANK.y + 30, CRANK.z + 30]], { azimuth: 45, pad: 14 });
const { P, S, L, D, at, byDepth } = C;

function machine() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BODY, -4, 1, P)}" style="filter:blur(8px)"/>`];
  for (const [x, y] of byDepth(k.corners(BODY, 9))) out.push(S(k.cylinder(x, y, 4, -4, 4, P, 20), { tone: "lo" }));
  out.push(S(k.slabOf(BODY, 0, 6, P, 8, 0.8), { tone: "mid" }));
  const upper = k.insetPlan(BODY, 2);
  out.push(S(k.slabOf(upper, 6, BODY_H - 6, P, 8, 1), { tone: "mid", inner: L(k.sideSeam(upper, 13, P, 8), { tone: "faint" }) }));
  // keypad well: a recessed plate with a groove
  out.push(S(k.slabOf(DECK, BODY_H, 0.6, P, 3), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(DECK, -2), BODY_H, P, 3), { tone: "faint" }));
  out.push(screws(C, k.corners(DECK, 2).map(([x, y]) => [x, y, BODY_H + 0.6])));
  // display window on the right: a slab with an inset glass
  const win = { x: 24, y: -4, w: 18, d: 14, r: 2 };
  out.push(S(k.slabOf(win, BODY_H, 2, P, 3, 0.4), { tone: "mid" }));
  out.push(S(k.slabOf(k.insetPlan(win, 2.4), BODY_H + 2, 0.2, P, 3), { tone: "lo", crease: "none" }));
  out.push(labelPlate(C, { x: 24, y: 18, w: 18, d: 10, r: 1 }, BODY_H));
  // roll brackets and the roll (along x)
  for (const bx of [ROLL.x - ROLL.w / 2 - 3, ROLL.x + ROLL.w / 2]) {
    const br = { x: bx, y: ROLL.y - 4, w: 3, d: 8, r: 1 };
    out.push(S(k.slabOf(br, BODY_H, ROLL.r + 6, P, 2, 0.3), { tone: "mid" }));
  }
  const F = G.frameAlong([ROLL.x - ROLL.w / 2, ROLL.y, BODY_H + ROLL.r + 3], [1, 0, 0]);
  out.push(S(G.disc(0, ROLL.w, ROLL.r, F, P), { tone: "hi", crease: "lo", inner: L(G.arcOf(F, ROLL.w * 0.5, ROLL.r, P), { tone: "faint" }) }));
  out.push(S(G.disc(-1.6, 0, 2.4, F, P), { tone: "mid" }));
  // tape guide: a slot bar the tape rises through, and the tear bar on top of it
  const guide = { x: TAPE.x - 3, y: TAPE.y - 3, w: TAPE.w + 6, d: 6, r: 1.2 };
  out.push(S(k.slabOf(guide, BODY_H, 2, P, 3, 0.4), { tone: "mid" }));
  out.push(L(k.planOutline({ x: TAPE.x - 0.4, y: TAPE.y - 0.9, w: TAPE.w + 0.8, d: 1.8, r: 0.4 }, BODY_H + 2, P, 2), { tone: "hi" }));
  // crank boss on the +x face
  out.push(S(G.disc(0, 3, 6, G.frameAlong([BODY.x + BODY.w - 1, CRANK.y, CRANK.z], [1, 0, 0]), P), { tone: "mid" }));
  return out.join("");
}

/** A key, built at rest; its group moves down when pressed. */
function key([x, y], tall = false) {
  if (tall) {
    const plan = { x: x - 3.6, y: y - 4.6, w: 7.2, d: 9.2, r: 1.8 };
    return S(k.slabOf(plan, BODY_H + 0.6, 4, P, 3, 0.5), { tone: "hi", crease: "lo" }) + L(k.planOutline(k.insetPlan(plan, 1.2), BODY_H + 4.6, P, 3), { tone: "faint" });
  }
  return S(k.cylinder(x, y, KEY_R, BODY_H + 0.6, 1.4, P, 24), { tone: "mid" }) + S(k.cylinder(x, y, KEY_R - 0.6, BODY_H + 2, 2.4, P, 24, 0.4), { tone: "hi", crease: "lo" });
}

const svg = k.figureSvg({
  width: C.width,
  height: C.height,
  label: "An adding machine on a desk. Four numbers are keyed in: floor area, the monthly electric bill, the monthly gas bill and the building's age. The crank on the side pulls each one onto a paper tape that rises from a roll at the back, and the last line printed is the yearly waste estimate.",
  body: [
    machine(),
    `<g data-part="tape"></g>`,
    ...KEYS.map((p, i) => `<g data-key="${i}">${key(p)}</g>`),
    ...FN.map((p, i) => `<g data-key="${KEYS.length + i}">${key(p, true)}</g>`),
    `<g data-part="crank"></g>`,
  ],
});

emit("smallbiz", {
  svg,
  fig: "Fig 7",
  title: "Four numbers",
  hint: "Hover to pause",
  readout: "Floor area · 2,500 sq ft",
  caption: "",
  aria: { role: "img", label: "Adding machine" },
  data: { P, TAPE, BODY_H, CRANK, BODY_W: BODY.x + BODY.w },
});
