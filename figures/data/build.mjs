// Fig: Data sources. A reader with three card slots. Each source is a card: the owner's
// questionnaire, the City of Chicago benchmarking record, and twelve months of bills (or Green
// Button data). A card pushed down into its slot is being read; the gauge shows the confidence the
// best inserted source allows: questionnaire = Low, city data = Medium, bills = High.
import { k, setup, basePlate, labelPlate, knob, screws, emit } from "../common.mjs";

const PLATE = { x: -112, y: -58, w: 196, d: 104, r: 9 };
const BOX = { x: -96, y: -40, w: 150, d: 66, r: 5 };
const BOX_H = 26;
const TOP = BOX_H;
const SLOTS = [-70, -38, -6]; // x centre of each slot
const SLOT_Y = -10;
const CARD = { w: 26, d: 1.6, h: 36 };
const OUT_Z = TOP - 4; // card bottom when ejected (4 units still in the slot)
const IN_Z = TOP - CARD.h + 9; // pushed down, 9 units showing
const GAUGE = { x: 30, y: -10, R: 15 };
const NAMES = ["Questionnaire", "City data", "Bills"];
const LEVEL = ["Low", "Medium", "High"];

const C = setup([...k.boxCorners(PLATE, -15, 0), [SLOTS[0], SLOT_Y, OUT_Z + CARD.h + 2], [SLOTS[2], SLOT_Y, OUT_Z + CARD.h + 2]], { azimuth: 50, pad: 26 });
const { P, S, L, D, at, byDepth } = C;

function bench() {
  const out = [basePlate(C, PLATE, { h: 11, inset: 22 })];
  out.push(labelPlate(C, { x: -96, y: 32, w: 40, d: 9, r: 1.2 }));
  return out.join("");
}

function console_() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BOX, 0, 1, P)}" style="filter:blur(5px)"/>`];
  out.push(S(k.slabOf({ ...BOX, x: BOX.x - 2, y: BOX.y - 2, w: BOX.w + 4, d: BOX.d + 4 }, 0, 3, P, 6, 0.6), { tone: "lo" }));
  out.push(S(k.slabOf(BOX, 3, BOX_H - 3, P, 6, 1), { tone: "mid", inner: L(k.sideSeam(BOX, 9, P, 6), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(BOX, 3.4), TOP, P, 6), { tone: "faint" }));
  out.push(screws(C, k.corners(BOX, 2.4).map(([x, y]) => [x, y, TOP])));
  // slot bezels: a raised lip around each slot, the slot itself a closed dark outline
  for (const sx of SLOTS) {
    const lip = { x: sx - CARD.w / 2 - 3, y: SLOT_Y - 3.2, w: CARD.w + 6, d: 6.4, r: 1.6 };
    out.push(S(k.slabOf(lip, TOP, 1.6, P, 3, 0.4), { tone: "mid" }));
    out.push(L(k.planOutline({ x: sx - CARD.w / 2 - 0.6, y: SLOT_Y - 1.2, w: CARD.w + 1.2, d: 2.4, r: 0.6 }, TOP + 1.6, P, 2), { tone: "hi" }));
    // a status window in front of each slot
    out.push(`<g data-led="${SLOTS.indexOf(sx)}">${S(k.slabOf({ x: sx - 4, y: SLOT_Y + 8, w: 8, d: 4, r: 1 }, TOP, 0.8, P, 2), { tone: "mid" })}</g>`);
  }
  // gauge, face up: an arc of three zones
  const { x, y, R } = GAUGE;
  out.push(S(k.cylinder(x, y, R + 2.4, TOP, 1.6, P, 48), { tone: "mid" }));
  out.push(S(k.cylinder(x, y, R, TOP + 1.6, 3, P, 64, 0.6), { tone: "hi", crease: "lo" }));
  out.push(L(k.ring(x, y, R - 1.6, TOP + 4.6, P, 64), { tone: "lo" }));
  const span = Math.PI * 1.2, from = -span / 2;
  const t = k.radialTicks(x, y, R - 1.6, 30, 10, TOP + 4.6, [1.1, 2.5], P, from, span);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(L(k.ring(x, y, 1.4, TOP + 4.6, P, 14), { tone: "mid" }));
  out.push(k.faceTextSvg(k.topMatrix([x, y + 7], TOP + 4.6, P, "x"), "CONFIDENCE", { size: 2, tone: "lo", anchor: "middle" }));
  // vents on the near face: closed slots in the face plane, so they have no loose ends
  const fy = BOX.y + BOX.d, vent = [];
  for (let v = 0; v < 9; v++) {
    const vx = BOX.x + 14 + v * 6.2, z0 = 10, z1 = 21, w = 2.2;
    const p = [[vx, fy, z0], [vx + w, fy, z0], [vx + w, fy, z1], [vx, fy, z1]].map((q) => at(q));
    vent.push(`M${p[0][0]} ${p[0][1]}L${p[1][0]} ${p[1][1]}L${p[2][0]} ${p[2][1]}L${p[3][0]} ${p[3][1]}Z`);
  }
  out.push(L(vent.join(""), { tone: "lo" }));
  // a badge plate on the near face, screwed at both ends
  const bp = [[BOX.x + 82, fy, 18], [BOX.x + 128, fy, 18], [BOX.x + 128, fy, 12], [BOX.x + 82, fy, 12]].map((q) => at(q));
  out.push(L(`M${bp[0][0]} ${bp[0][1]}L${bp[1][0]} ${bp[1][1]}L${bp[2][0]} ${bp[2][1]}L${bp[3][0]} ${bp[3][1]}Z`, { tone: "mid" }));
  out.push(D([at([BOX.x + 84.5, fy, 15]), at([BOX.x + 125.5, fy, 15])], { size: 0.45 }));
  // reset knob and a cable gland at the back
  out.push(knob(C, 32, 14, 5, TOP, 4, 0.8));
  out.push(S(k.cylinder(BOX.x + BOX.w - 14, BOX.y + 10, 4, TOP, 3, P, 24), { tone: "mid" }));
  out.push(L(k.ring(BOX.x + BOX.w - 14, BOX.y + 10, 2, TOP + 3, P, 16), { tone: "lo" }));
  return out.join("");
}

/** A card standing in its slot, built with its bottom at z = 0. Engraving differs per source. */
function card(i) {
  const sx = SLOTS[i];
  const plan = { x: sx - CARD.w / 2, y: SLOT_Y - CARD.d / 2, w: CARD.w, d: CARD.d, r: 0.4 };
  const out = [S(k.slabOf(plan, 0, CARD.h, P, 2), { tone: "hi", crease: "lo" })];
  const fy = SLOT_Y + CARD.d / 2; // the near face
  const seg = (a, b) => k.segment([a[0], fy, a[1]], [b[0], fy, b[1]], P);
  const x0 = plan.x + 3, x1 = plan.x + CARD.w - 3, top = CARD.h - 3;
  const lines = [];
  // a header rule across the face, edge to edge
  const head = seg([plan.x, top - 5], [plan.x + CARD.w, top - 5]);
  if (i === 0) {
    // questionnaire: rows of tick boxes and answer lines
    for (let r = 0; r < 4; r++) {
      const z = top - 9 - r * 5;
      const bx = x0, b = 2.4;
      lines.push(seg([bx, z], [bx + b, z]) + seg([bx + b, z], [bx + b, z - b]) + seg([bx + b, z - b], [bx, z - b]) + seg([bx, z - b], [bx, z]));
      out.push(k.lineSvg(seg([bx + 4, z - 1.2], [x1 - (r % 2 ? 6 : 2), z - 1.2]), { tone: "lo", free: true }));
    }
  } else if (i === 1) {
    // city record: a small block map
    for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) {
      const bx = x0 + c * 5.2, z = top - 9 - r * 5.6;
      lines.push(seg([bx, z], [bx + 3.8, z]) + seg([bx + 3.8, z], [bx + 3.8, z - 4]) + seg([bx + 3.8, z - 4], [bx, z - 4]) + seg([bx, z - 4], [bx, z]));
    }
  } else {
    // bills: twelve monthly bars on a baseline
    const base = 6;
    const bars = [];
    for (let m = 0; m < 12; m++) {
      const h = [14, 13, 11, 9, 8, 10, 13, 14, 10, 8, 10, 13][m];
      const bx = x0 + m * 1.7;
      bars.push(seg([bx, base], [bx, base + h]));
    }
    // each bar rises from the baseline; its top is a printed value, so it ends free
    out.push(L(bars.join(""), { tone: "mid", free: "end" }));
    lines.push(seg([plan.x, base], [plan.x + CARD.w, base]));
  }
  out.push(L(head, { tone: "lo", free: true }));
  out.push(L(lines.join(""), { tone: i === 2 ? "mid" : "lo" }));
  // a contact strip at the bottom edge, edge to edge
  out.push(L(seg([plan.x, 3], [plan.x + CARD.w, 3]), { tone: "faint" }));
  return out.join("");
}

// Clip each card to above its slot line, so the part inside the console never shows.
function clipFor(i) {
  const sx = SLOTS[i];
  const a = at([sx - CARD.w / 2 - 1, SLOT_Y + CARD.d / 2, TOP + 1.6]);
  const b = at([sx + CARD.w / 2 + 1, SLOT_Y + CARD.d / 2, TOP + 1.6]);
  const up = 400;
  return `<clipPath id="card-clip-${i}"><path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}L${b[0]} ${b[1] - up}L${a[0]} ${a[1] - up}Z"/></clipPath>`;
}

const svg = k.figureSvg({
  width: C.width,
  height: C.height,
  label: "A reader on a bench with three card slots. One card is the owner's questionnaire, one the City of Chicago benchmarking record, one twelve months of utility bills. A card pushed down into its slot is being read, and the gauge shows the confidence the best inserted source allows: low for the questionnaire, medium for city data, high for bills.",
  body: [
    `<defs>${SLOTS.map((_, i) => clipFor(i)).join("")}</defs>`,
    bench(),
    console_(),
    ...SLOTS.map((_, i) => `<g clip-path="url(#card-clip-${i})"><g data-card="${i}" transform="${k.translateAlong(P, [0, 0, OUT_Z])}">${card(i)}</g></g>`),
    `<path data-part="needle" class="iso-line" data-tone="lit" data-free="start" d="" style="stroke-width:1.1"/>`,
  ],
});

emit("data", {
  svg,
  fig: "Fig 4",
  title: "Three sources",
  hint: "Hover a card to read it",
  readout: "Questionnaire · Low",
  caption: "",
  aria: { role: "slider", label: "Card reader: arrow keys add sources" },
  data: { P, SLOTS, OUT_Z, IN_Z, GAUGE, TOP, NAMES, LEVEL },
});
