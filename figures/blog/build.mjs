// Fig: Library. A row of guide books between two bookends on a reading desk, with a desk lamp.
// The guide being read slides out of the row; two are published, three are still being written.
import { k, setup, labelPlate, screws, emit } from "../common.mjs";
import * as G from "../kit/lathe.mjs";

const DESK = { x: -86, y: -40, w: 170, d: 84, r: 5 };
const SHELF = { x: -64, y: -24, w: 110, d: 46, r: 2 };
const SHELF_Z = 6;
// books along x: thickness, height, depth; published or not
const BOOKS = [
  { t: 13, h: 48, d: 26, pub: true, title: "How your building loses money" },
  { t: 10, h: 42, d: 24, pub: true, title: "Built for Chicago" },
  { t: 12, h: 52, d: 26, pub: false, title: "Benchmarking is due June 1" },
  { t: 9, h: 44, d: 24, pub: false, title: "How C-PACE pays for upgrades" },
  { t: 14, h: 46, d: 25, pub: false, title: "Stacking ComEd and Peoples Gas rebates" },
];
const START = SHELF.x + 16;
const xs = []; { let x = START; for (const b of BOOKS) { xs.push(x); x += b.t + 1.2; } }
const PULL = 13;

const C = setup([...k.boxCorners(DESK, -4, 0), [SHELF.x, SHELF.y, SHELF_Z + 60], [70, -30, 76]], { azimuth: 52, pad: 18 });
const { P, S, L, D, at, byDepth } = C;

function desk() {
  const out = [`<path class="iso-halo" d="${k.haloOf(DESK, -4, 1, P)}" style="filter:blur(8px)"/>`];
  out.push(S(k.slabOf(DESK, -4, 4, P, 6, 0.8), { tone: "mid", inner: L(k.sideSeam(DESK, -2, P, 6), { tone: "faint" }) }));
  // shelf board with a lip at the front
  out.push(S(k.slabOf(SHELF, 0, SHELF_Z, P, 3, 0.6), { tone: "mid", inner: L(k.sideSeam(SHELF, 2.6, P, 3), { tone: "faint" }) }));
  out.push(screws(C, k.corners(SHELF, 3).map(([x, y]) => [x, y, SHELF_Z])));
  out.push(labelPlate(C, { x: -70, y: 22, w: 40, d: 10, r: 1 }));
  return out.join("");
}

/** An L bookend: a foot under the books and an upright plate. side -1: left end, +1: right end. */
function bookend(x, side) {
  const out = [];
  const plate = { x: side < 0 ? x - 3 : x, y: SHELF.y + 3, w: 3, d: 28, r: 0.6 };
  const foot = { x: side < 0 ? x - 3 : x - 10, y: SHELF.y + 5, w: 13, d: 24, r: 0.6 };
  out.push(S(k.slabOf(foot, SHELF_Z, 1.2, P, 2), { tone: "mid" }));
  out.push(S(k.slabOf(plate, SHELF_Z, 34, P, 2, 0.4), { tone: "mid" }));
  out.push(screws(C, [[plate.x + 1.5, plate.y + 3, SHELF_Z + 34], [plate.x + 1.5, plate.y + plate.d - 3, SHELF_Z + 34]], 0.4));
  return out.join("");
}

/** A book standing on the shelf, spine facing +y. Built in place; its group slides +y. */
function book(i) {
  const b = BOOKS[i];
  const plan = { x: xs[i], y: SHELF.y + 3, w: b.t, d: b.d, r: 0.8 };
  const z = SHELF_Z;
  // bands on the spine: a band near the top and one near the bottom, wrapping the visible faces
  const bands = [z + 5, z + b.h - 7, z + b.h - 9].map((bz) => k.sideSeam(plan, bz, P, 3)).join("");
  const out = [S(k.slabOf(plan, z, b.h, P, 3, 0.5), { tone: b.pub ? "hi" : "mid", crease: "lo", inner: L(bands, { tone: b.pub ? "mid" : "lo" }) })];
  // page block: the top shows the pages inset from the cover
  out.push(L(k.planOutline({ x: plan.x + 1.2, y: plan.y + 1.6, w: plan.w - 2.4, d: plan.d - 3.2, r: 0.3 }, z + b.h, P, 2), { tone: "faint" }));
  // a short title block on the spine (printed text)
  const fy = plan.y + plan.d;
  const t = [];
  for (const [f, w] of [[0.62, 0.55], [0.55, 0.35]]) t.push(k.segment([plan.x + b.t * (0.5 - w / 2), fy, z + b.h * f], [plan.x + b.t * (0.5 + w / 2), fy, z + b.h * f], P));
  out.push(L(t.join(""), { tone: b.pub ? "mid" : "lo", free: true }));
  return out.join("");
}

function lamp() {
  const bx = 70, by = -24;
  const out = [S(k.cylinder(bx, by, 11, 0, 3, P, 40, 0.6), { tone: "mid" }), S(k.cylinder(bx, by, 4, 3, 2, P, 24), { tone: "mid" })];
  const elbow = [bx - 4, by - 6, 50], head = [bx - 24, by + 4, 58];
  const arm = (a, b) => {
    const dir = G.unit3(G.sub3(b, a));
    return S(G.disc(0, G.len3(G.sub3(b, a)), 1.4, G.frameAlong(a, dir), P), { tone: "mid" });
  };
  out.push(arm([bx, by, 5], elbow));
  out.push(S(G.sphereOf(elbow, 2.6, P), { tone: "mid" }));
  out.push(arm(elbow, head));
  out.push(S(G.sphereOf(head, 2.4, P), { tone: "mid" }));
  // shade: a turned cone pointing down at the books
  const F = G.frameAlong([head[0] - 2, head[1] + 1, head[2] - 2], G.unit3([-0.5, 0.3, -1]));
  out.push(S(G.solidOf([[0, 3], [3, 4], [14, 11.5, 1], [15, 12]], F, P), { tone: "hi", crease: "lo" }));
  return { svg: out.join(""), F };
}

const LAMP = lamp();
const svg = k.figureSvg({
  width: C.width,
  height: C.height,
  label: "A reading desk with a row of five guide books standing between two bookends and a desk lamp leaning over them. The first two guides are published; the other three are being written. The guide being read slides out of the row.",
  body: [
    desk(),
    bookend(START - 1.2, -1),
    `<g data-part="books">${BOOKS.map((_, i) => `<g data-book="${i}">${book(i)}</g>`).join("")}</g>`,
    bookend(xs[xs.length - 1] + BOOKS[BOOKS.length - 1].t + 1.2, 1),
    LAMP.svg,
  ],
});

emit("blog", {
  svg,
  fig: "Fig 9",
  title: "Guides on the shelf",
  hint: "Hover to pull a guide",
  readout: BOOKS[0].title,
  caption: "",
  aria: { role: "slider", label: "Bookshelf: arrow keys pull each guide" },
  data: { P, BOOKS: BOOKS.map((b) => ({ title: b.title, pub: b.pub })), PULL },
});
