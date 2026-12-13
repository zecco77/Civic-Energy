// Fig: How it works. A four-station transfer line: a model building rides a pallet along two rails
// and stops under each station in turn. At each stop the station's tool lowers onto the roof:
// a dial gauge (diagnose), a stamp (plan), a chuck (fix), a probe with a lamp (verify).
import { k, setup, basePlate, ruler, labelPlate, knob, screws, modelBuilding, emit } from "../common.mjs";

const PLATE = { x: -158, y: -70, w: 316, d: 128, r: 9 };
const RAILS = [-11, 7]; // y of each rail (4 wide)
const RAIL_X = [-146, 146];
const STATIONS = [-102, -34, 34, 102];
const STATION_Y = -50; // post centre
const PALLET = { x: -26, y: -20, w: 52, d: 36, r: 3 };
const PALLET_Z = 3, PALLET_TOP = 9;
const TIERS = [{ w: 34, d: 26, h: 28 }, { w: 25, d: 20, h: 18 }, { w: 16, d: 13, h: 11 }];
const ARM_Z = 104; // underside of the arm
const ARM_H = 5;
const POST_TOP = ARM_Z + ARM_H + 4;
const HEAD_Z = 92; // bottom of each head
const TOOL_REST = 8; // gap between tool tip and roof at rest
const NAMES = ["Diagnose", "Plan", "Fix", "Verify"];

const C = setup(
  [...k.boxCorners(PLATE, -15, 0), [STATIONS[0], STATION_Y, POST_TOP + 2], [STATIONS[3], STATION_Y, POST_TOP + 2], [STATIONS[0], 0, ARM_Z + 14], [STATIONS[3], 8, ARM_Z + 14]],
  { azimuth: 56, pad: 22 },
);
const { P, S, L, D, at, byDepth } = C;

function bench() {
  const out = [basePlate(C, PLATE, { h: 11, inset: 24 })];
  out.push(ruler(C, { x: -138, y: PLATE.y + PLATE.d - 16, w: 230, d: 7, r: 1 }));
  out.push(labelPlate(C, { x: 98, y: 43, w: 40, d: 10, r: 1.2 }));
  // control box: four indicator windows (one per station), a selector knob and a stop button
  const box = { x: 98, y: 19, w: 40, d: 19, r: 2.4 };
  out.push(`<path class="iso-halo" d="${k.haloOf(box, 0, 1, P)}" style="filter:blur(4px)"/>`);
  out.push(S(k.slabOf(box, 0, 10, P, 4, 0.7), { tone: "mid", inner: L(k.sideSeam(box, 7, P, 4), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(box, 2.2), 10, P, 4), { tone: "faint" }));
  [0, 1, 2, 3].forEach((i) => out.push(`<g data-led="${i}">${S(k.cylinder(box.x + 7 + i * 5.2, box.y + 6, 1.5, 10, 0.8, P, 14), { tone: "mid" })}</g>`));
  out.push(knob(C, box.x + 11, box.y + 14, 3.2, 10, 3.2, 0.9));
  out.push(S(k.cylinder(box.x + 30, box.y + 12, 4.4, 10, 1.6, P, 28), { tone: "mid" }));
  out.push(S(k.cylinder(box.x + 30, box.y + 12, 3.4, 11.6, 3, P, 28, 0.5), { tone: "hi", crease: "lo" }));
  out.push(screws(C, k.corners(box, 1.8).map(([x, y]) => [x, y, 10])));
  return out.join("");
}

function rails() {
  const out = [];
  for (const y of RAILS) {
    const plan = { x: RAIL_X[0], y, w: RAIL_X[1] - RAIL_X[0], d: 4, r: 1 };
    out.push(S(k.slabOf(plan, 0, 3, P, 3, 0.4), { tone: "mid" }));
    out.push(D([RAIL_X[0] + 8, -68, 0, 68, RAIL_X[1] - 8].map((x) => at([x, y + 2, 3])), { size: 0.4 }));
  }
  for (const x of [RAIL_X[0] - 6, RAIL_X[1] + 1]) {
    out.push(S(k.slabOf({ x, y: RAILS[0] - 4, w: 5, d: RAILS[1] - RAILS[0] + 12, r: 1.2 }, 0, 8, P, 3, 0.5), { tone: "mid" }));
    out.push(D([at([x + 2.5, RAILS[0] - 1, 8]), at([x + 2.5, RAILS[1] + 5, 8])], { size: 0.45 }));
  }
  // stop pins: a small round marker beside the front rail at each station
  for (const x of STATIONS) {
    out.push(S(k.cylinder(x, RAILS[1] + 9, 1.6, 0, 1.4, P, 16), { tone: "mid" }));
    out.push(L(k.ring(x, RAILS[1] + 9, 0.7, 1.4, P, 12), { tone: "lo" }));
  }
  return out.join("");
}

/** Back of each station: foot block, post, collar, clamp with thumb screw. */
function stationBack(i) {
  const sx = STATIONS[i];
  const out = [];
  const foot = { x: sx - 10, y: STATION_Y - 8, w: 20, d: 16, r: 2 };
  out.push(`<path class="iso-halo" d="${k.haloOf(foot, 0, 1, P)}" style="filter:blur(4px)"/>`);
  out.push(S(k.slabOf(foot, 0, 7, P, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(foot, 3, P, 4), { tone: "faint" }) }));
  out.push(screws(C, k.corners(foot, 3).map(([x, y]) => [x, y, 7])));
  out.push(S(k.cylinder(sx, STATION_Y, 5, 7, 4, P, 28), { tone: "mid" }));
  out.push(S(k.cylinder(sx, STATION_Y, 3.2, 11, ARM_Z - 6 - 11, P, 28), { tone: "mid", crease: "none", inner: L([40, 64].map((z) => k.sideArc(sx, STATION_Y, 3.2, z, P, 16)).join(""), { tone: "faint" }) }));
  const clamp = { x: sx - 7, y: STATION_Y - 7, w: 14, d: 14, r: 2.4 };
  out.push(S(k.slabOf(clamp, ARM_Z - 6, ARM_H + 12, P, 4, 0.6), { tone: "mid" }));
  out.push(S(k.cylinder(sx, STATION_Y, 3.2, ARM_Z + ARM_H + 6, POST_TOP - ARM_Z - ARM_H - 6, P, 28), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(sx, STATION_Y, 3.8, POST_TOP, 1.6, P, 28), { tone: "mid" }));
  // thumb screw on the clamp's front face
  const ty = clamp.y + clamp.d;
  out.push(S(k.slabOf({ x: sx + 2 - 1.3, y: ty, w: 2.6, d: 2.6, r: 0.6 }, ARM_Z, 3.4, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(sx + 2, ty + 3.6, 2.4, ARM_Z - 1.2, 5.8, P, 18), { tone: "mid" }));
  out.push(L(k.knurl(sx + 2, ty + 3.6, 2.4, ARM_Z - 1.2, ARM_Z + 4.6, 16, P), { tone: "lo" }));
  return out.join("");
}

/** The arm reaching over the rails, and the head hanging at its end. */
function stationFront(i) {
  const sx = STATIONS[i];
  const out = [];
  const arm = { x: sx - 3.5, y: STATION_Y + 7, w: 7, d: -STATION_Y - 7 + 9, r: 1.6 };
  out.push(S(k.slabOf(arm, ARM_Z, ARM_H, P, 3, 0.5), { tone: "mid" }));
  out.push(screws(C, [[sx, arm.y + 4, ARM_Z + ARM_H], [sx, arm.y + arm.d - 4, ARM_Z + ARM_H]]));
  // bushing through the arm end, the head hangs below it
  out.push(S(k.cylinder(sx, 0, 5.2, HEAD_Z + 6, ARM_Z - HEAD_Z - 6, P, 28), { tone: "mid", inner: L(k.sideArc(sx, 0, 5.2, HEAD_Z + 10, P, 16), { tone: "faint" }) }));
  const headTop = ARM_Z + ARM_H;
  if (i === 0) {
    // dial gauge, face up, on top of the arm end
    const R = 11, z = headTop, H = 6;
    out.push(S(k.cylinder(sx, 0, 3, z, 2, P, 20), { tone: "mid" }));
    out.push(S(k.cylinder(sx, 0, R, z + 2, H, P, 64, 0.7), { tone: "hi", crease: "lo", inner: L(k.sideArc(sx, 0, R, z + 2 + H - 2.4, P, 40), { tone: "faint" }) }));
    out.push(L(k.knurl(sx, 0, R, z + 2 + H - 2.4, z + 2 + H, 60, P, 0.3), { tone: "lo" }));
    out.push(L(k.ring(sx, 0, R - 1.6, z + 2 + H, P, 64), { tone: "lo" }));
    const t = k.radialTicks(sx, 0, R - 2.2, 40, 5, z + 2 + H, [1, 2.1], P);
    out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
    out.push(L(k.ring(sx, 0, 1.1, z + 2 + H, P, 14), { tone: "mid" }));
  } else if (i === 1) {
    // stamp: a square head with a grip
    const plan = { x: sx - 8, y: -8, w: 16, d: 16, r: 1.6 };
    out.push(S(k.slabOf(plan, headTop, 6, P, 3, 0.6), { tone: "hi", crease: "lo", inner: L(k.sideSeam(plan, headTop + 2, P, 3), { tone: "faint" }) }));
    out.push(L(k.planOutline(k.insetPlan(plan, 2.2), headTop + 6, P, 3), { tone: "faint" }));
    out.push(knob(C, sx, 0, 4, headTop + 6, 5, 0.6));
  } else if (i === 2) {
    // spindle motor with fins on top of the arm
    out.push(S(k.cylinder(sx, 0, 8, headTop, 14, P, 48, 0.6), { tone: "hi", crease: "lo", inner: L([3, 5.5, 8, 10.5].map((d) => k.sideArc(sx, 0, 8, headTop + d, P, 32)).join(""), { tone: "faint" }) }));
    out.push(S(k.cylinder(sx, 0, 5, headTop + 14, 2.4, P, 32), { tone: "mid" }));
    out.push(D(k.corners({ x: sx - 5.6, y: -5.6, w: 11.2, d: 11.2, r: 0 }, 0).map(([x, y]) => at([x, y, headTop + 14])), { size: 0.45 }));
  } else {
    // probe head with a lamp
    out.push(S(k.slabOf({ x: sx - 7, y: -6, w: 14, d: 12, r: 2.6 }, headTop, 7, P, 4, 0.6), { tone: "hi", crease: "lo" }));
    out.push(S(k.cylinder(sx, 0, 3.6, headTop + 7, 1.4, P, 20), { tone: "mid" }));
  }
  // every station has a lamp on the arm: lit when its stop is active
  out.push(`<g data-lamp="${i}">${S(k.cylinder(sx, STATION_Y + 14, 2.6, ARM_Z + ARM_H, 3.2, P, 20), { tone: "mid" })}${L(k.ring(sx, STATION_Y + 14, 1.2, ARM_Z + ARM_H + 3.2, P, 14), { tone: "lo" })}</g>`);
  return out.join("");
}

/** What lowers from each head: drawn before the bushing, so its top hides inside it. */
function tool(i) {
  const sx = STATIONS[i];
  const tip = 0; // built with its tip at z = 0, moved up into place
  const out = [];
  const len = HEAD_Z + 6 - 0; // long enough that the top always stays inside the bushing
  if (i === 0) {
    out.push(S(k.cylinder(sx, 0, 2.2, tip, 1.6, P, 16), { tone: "hi" }));
    out.push(S(k.cylinder(sx, 0, 1.1, tip + 1.6, 34, P, 14), { tone: "hi", crease: "none" }));
  } else if (i === 1) {
    const pad = { x: sx - 6, y: -6, w: 12, d: 12, r: 1 };
    out.push(S(k.slabOf(pad, tip, 2.2, P, 3, 0.4), { tone: "hi", crease: "lo" }));
    out.push(S(k.slabOf(k.insetPlan(pad, 2), tip + 2.2, 2, P, 3), { tone: "mid" }));
    out.push(S(k.cylinder(sx, 0, 1.8, tip + 4.2, 32, P, 16), { tone: "mid", crease: "none" }));
  } else if (i === 2) {
    out.push(S(k.cylinder(sx, 0, 0.9, tip, 5, P, 12), { tone: "hi", crease: "none" }));
    out.push(S(k.cylinder(sx, 0, 3.2, tip + 5, 5, P, 24), { tone: "mid" }));
    out.push(`<g data-chuck>${L(k.knurl(sx, 0, 3.2, tip + 5, tip + 10, 14, P), { tone: "lo" })}</g>`);
    out.push(S(k.cylinder(sx, 0, 1.6, tip + 10, 26, P, 16), { tone: "mid", crease: "none" }));
  } else {
    out.push(S(k.cylinder(sx, 0, 1.6, tip, 2, P, 16), { tone: "hi" }));
    out.push(S(k.cylinder(sx, 0, 1, tip + 2, 34, P, 14), { tone: "hi", crease: "none" }));
  }
  void len;
  return out.join("");
}

function pallet() {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(PALLET, 3), PALLET_Z, 0.1, P)}" style="filter:blur(4px)"/>`];
  out.push(S(k.slabOf(PALLET, PALLET_Z, PALLET_TOP - PALLET_Z, P, 5, 0.6), { tone: "mid", inner: L(k.sideSeam(PALLET, PALLET_Z + 2.4, P, 5), { tone: "faint" }) }));
  for (const [x, y] of k.corners(PALLET, 4)) out.push(D([at([x, y, PALLET_TOP])], { size: 0.45 }));
  out.push(L(k.planOutline(k.insetPlan(PALLET, 3.4), PALLET_TOP, P, 4), { tone: "faint" }));
  // locating pin and handle on the near face
  const hx = PALLET.x + PALLET.w - 9, hy = PALLET.y + PALLET.d;
  out.push(S(k.slabOf({ x: hx - 1.6, y: hy - 0.4, w: 3.2, d: 3, r: 0.8 }, PALLET_Z + 1.2, 3, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(hx, hy + 3.6, 2.4, PALLET_Z, 4.8, P, 18), { tone: "mid" }));
  out.push(L(k.knurl(hx, hy + 3.6, 2.4, PALLET_Z, PALLET_Z + 4.8, 16, P), { tone: "lo" }));
  const b = modelBuilding(C, 0, -2, PALLET_TOP + 1.2, TIERS, { floor: 4 });
  out.push(S(k.slabOf({ x: -19, y: -16, w: 38, d: 28, r: 1 }, PALLET_TOP, 1.2, P, 3), { tone: "lo", crease: "none" }));
  out.push(b.svg);
  return { svg: out.join(""), roof: b.top };
}

const P0 = pallet();
const ROOF = P0.roof; // building top z
const toolZ = (i, down) => ROOF + (down ? (i === 1 ? 0 : 0.2) : TOOL_REST);

// station order: far (small x) first. Each station's front part is its own group so live code can
// move it in front of or behind the pallet as the pallet passes.
const svg = k.figureSvg({
  width: C.width,
  height: C.height,
  label: "A four-station transfer line on a bench. A scale-model office tower rides a pallet along two rails and stops under each station in turn: a dial gauge to diagnose, a stamp to plan, a spindle to fix and a probe to verify. At each stop the station's tool lowers onto the roof and its lamp lights.",
  body: [
    bench(),
    ...STATIONS.map((_, i) => stationBack(i)),
    rails(),
    `<g data-part="pallet" transform="${k.translateAlong(P, [STATIONS[0], 0, 0])}">${P0.svg}</g>`,
    ...STATIONS.map((_, i) => `<g data-station="${i}"><g data-tool="${i}" transform="${k.translateAlong(P, [0, 0, toolZ(i, false)])}">${tool(i)}</g>${stationFront(i)}${i === 0 ? `<path data-part="needle" class="iso-line" data-tone="lit" data-free="start" d="" style="stroke-width:1.1"/>` : ""}</g>`),
  ],
});

emit("platform", {
  svg,
  fig: "Fig 2",
  title: "Four steps, one line",
  hint: "Hover to steer",
  readout: "1/4 · Diagnose · $4.3M waste",
  caption: "",
  aria: { role: "slider", label: "Transfer line: arrow keys move the building from station to station" },
  data: {
    P, STATIONS, NAMES, ROOF, TOOL_REST,
    dial: { x: STATIONS[0], z: ARM_Z + ARM_H + 2 + 6, R: 11 },
    toolDown: STATIONS.map((_, i) => toolZ(i, true)),
    toolUp: STATIONS.map((_, i) => toolZ(i, false)),
  },
});
