// Shared parts and output for the Civic Energy hero figures.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";

export { k };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export const WIDTH = 600;
export const HEIGHT = 400;

/** Camera plus short helpers bound to it. */
export function setup(points, { width = WIDTH, height = HEIGHT, pad = 30, azimuth = 45, elevation = 30, headroom = 0 } = {}) {
  const P = k.fitProjection(points, width, height, { pad, azimuth, elevation, headroom });
  const at = (p) => k.iso(p, P);
  const S = (paths, style) => k.solidSvg(paths, style);
  const L = (d, style) => k.lineSvg(d, style);
  const D = (pts, style) => k.dotsSvg(pts, style);
  const depth = (p) => k.depthOf(p, P);
  const byDepth = (list, key = (p) => [p[0], p[1], 0]) => [...list].sort((a, b) => depth(key(a)) - depth(key(b)));
  return { P, at, S, L, D, depth, byDepth, width, height };
}

/** Heavy base plate on four feet, with a groove, corner screws and a halo. */
export function basePlate(C, plan, { h = 10, foot = 5, footR = 6, inset = 20, groove = 5, screws = 9 } = {}) {
  const { P, S, L, D, at, byDepth } = C;
  const out = [`<path class="iso-halo" d="${k.haloOf(plan, -h - foot, h, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(plan, inset))) {
    out.push(S(k.cylinder(x, y, footR + 1.6, -h - foot, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, footR, -h - foot + 1.6, foot - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(plan, -h, h, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(plan, -h * 0.45, P, 8), { tone: "faint" }) }));
  if (groove) out.push(L(k.planOutline(k.insetPlan(plan, groove), 0, P), { tone: "lo" }));
  if (screws) {
    const pts = k.corners(plan, screws);
    out.push(L(pts.map(([x, y]) => k.ring(x, y, 2, 0, P, 16)).join(""), { tone: "lo" }));
    out.push(D(pts.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  }
  return out.join("");
}

/** A thin ruler strip with ticks hanging from its edge. axis "x" runs along x. */
export function ruler(C, strip, { z = 0, step = 4, every = 5, axis = "x" } = {}) {
  const { P, S, L, D, at } = C;
  const out = [S(k.slabOf(strip, z, 0.6, P, 3), { tone: "lo", crease: "none" })];
  const top = z + 0.6;
  const t = axis === "x"
    ? k.topTicks(strip.x + 3, strip.x + strip.w - 3, step, every, strip.y, top, [Math.min(2, strip.d * 0.35), Math.min(3.6, strip.d * 0.6)], P, "x")
    : k.topTicks(strip.y + 3, strip.y + strip.d - 3, step, every, strip.x, top, [Math.min(2, strip.w * 0.35), Math.min(3.6, strip.w * 0.6)], P, "y");
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  const ends = axis === "x"
    ? [[strip.x + 1.6, strip.y + strip.d * 0.7], [strip.x + strip.w - 1.6, strip.y + strip.d * 0.7]]
    : [[strip.x + strip.w * 0.7, strip.y + 1.6], [strip.x + strip.w * 0.7, strip.y + strip.d - 1.6]];
  out.push(D(ends.map(([x, y]) => at([x, y, top])), { size: 0.4 }));
  return out.join("");
}

/** A small label plate: thin slab, inset outline, three rule lines (printed text), two screws. */
export function labelPlate(C, plan, z = 0, along = "x") {
  const { P, S, L, D, at } = C;
  const out = [S(k.slabOf(plan, z, 0.8, P, 4), { tone: "lo", crease: "none" })];
  const top = z + 0.8;
  const inner = k.insetPlan(plan, 1.4);
  out.push(L(k.planOutline(inner, top, P, 4), { tone: "faint" }));
  const lines = [];
  if (along === "x") {
    const x0 = inner.x + 3, w = inner.w - 6;
    [0.3, 0.55, 0.78].forEach((f, i) => lines.push(k.lineOnTop([x0 + 3, inner.y + inner.d * f], [x0 + w * [0.82, 0.6, 0.4][i], inner.y + inner.d * f], top, P)));
    out.push(D([at([inner.x + 1.6, inner.y + inner.d / 2, top]), at([inner.x + inner.w - 1.6, inner.y + inner.d / 2, top])], { size: 0.4 }));
  } else {
    const y0 = inner.y + 3, d = inner.d - 6;
    [0.3, 0.55, 0.78].forEach((f, i) => lines.push(k.lineOnTop([inner.x + inner.w * f, y0 + 3], [inner.x + inner.w * f, y0 + d * [0.82, 0.6, 0.4][i]], top, P)));
    out.push(D([at([inner.x + inner.w / 2, inner.y + 1.6, top]), at([inner.x + inner.w / 2, inner.y + inner.d - 1.6, top])], { size: 0.4 }));
  }
  out.push(L(lines.join(""), { tone: "lo", free: true }));
  return out.join("");
}

/** A knurled knob with a pointer line on top. */
export function knob(C, cx, cy, r, z, h = 4, pointer = 0) {
  const { P, S, L } = C;
  return [
    S(k.cylinder(cx, cy, r, z, h, P, 32), { tone: "mid" }),
    L(k.knurl(cx, cy, r, z, z + h, Math.round(r * 6), P), { tone: "lo" }),
    L(k.lineOnTop([cx, cy], [cx + Math.cos(pointer) * r * 0.75, cy + Math.sin(pointer) * r * 0.75], z + h, P), { tone: "hi", free: "end" }),
  ].join("");
}

/** Screw dots for a list of world points. */
export const screws = (C, pts, size = 0.45) => C.D(pts.map((p) => C.at(p)), { size });

/**
 * Writes the figure module the site imports: the card HTML and whatever data the live code needs.
 * The stage div carries role and aria for keyboard use.
 */
export function emit(name, { svg, fig, title, hint, readout, caption, keys = [], aria, data = {} }) {
  const stage = `<div class="iso-stage" tabindex="0" role="${aria?.role || "img"}" aria-label="${aria?.label || title}">${svg}</div>`;
  const html = k.plateHtml({ fig, title, hint, readout, keys, caption, body: stage });
  const out = join(ROOT, "src/figures/gen", `${name}.ts`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `// Generated by figures/${name}/build.mjs. Do not edit.\nexport const html = ${JSON.stringify(html)};\nexport const data = ${JSON.stringify(data)} as any;\n`);
  // A standalone page too, for the skill's check scripts.
  writeFileSync(join(ROOT, "figures", name, `${name}.html`), k.pageHtml({ title, theme: "light", body: html, width: 620 }).replace('data-theme="light"', 'data-theme="civic"').replace("</style>", CIVIC_CSS + "</style>"));
  console.log("wrote", name, `${(html.length / 1024).toFixed(0)} KB`);
}

import { readFileSync } from "node:fs";
const CIVIC_CSS = readFileSync(join(ROOT, "src/iso/civic.css"), "utf8");

/**
 * A scale-model tower: tiers of rounded slabs, each stepping back, with floor bands
 * wrapping the visible faces (sideSeam as inner, so they end on the silhouette),
 * a rooftop plant box and a mast near one corner.
 * tiers: [{ w, d, h }] bottom to top, centred on (cx, cy).
 */
export function modelBuilding(C, cx, cy, z, tiers, { floor = 4, tone = "hi", lit = false, mast = true, roofBox = true } = {}) {
  const { P, S, L, D, at } = C;
  const out = [];
  let base = z;
  tiers.forEach((t, i) => {
    const plan = { x: cx - t.w / 2, y: cy - t.d / 2, w: t.w, d: t.d, r: 1 };
    const bands = [];
    for (let fz = base + floor; fz < base + t.h - 1.2; fz += floor) bands.push(k.sideSeam(plan, fz, P, 3));
    out.push(S(k.slabOf(plan, base, t.h, P, 3, 0.4), { tone, lit, crease: "lo", inner: L(bands.join(""), { tone: "faint" }) }));
    if (i < tiers.length - 1) out.push(L(k.planOutline(k.insetPlan(plan, 1.2), base + t.h, P, 3), { tone: "faint" }));
    base += t.h;
  });
  const top = tiers[tiers.length - 1];
  if (roofBox) {
    const box = { x: cx - top.w * 0.32, y: cy - top.d * 0.3, w: top.w * 0.4, d: top.d * 0.45, r: 0.6 };
    out.push(S(k.slabOf(box, base, 3, P, 3, 0.3), { tone: "mid" }));
    out.push(L(k.planOutline(k.insetPlan(box, 0.9), base + 3, P, 3), { tone: "faint" }));
  }
  if (mast) {
    const mx = cx + top.w * 0.26, my = cy + top.d * 0.22;
    out.push(S(k.cylinder(mx, my, 1.1, base, 1.2, P, 14), { tone: "mid" }));
    out.push(S(k.cylinder(mx, my, 0.45, base + 1.2, 9, P, 10), { tone: "mid", crease: "none" }));
  }
  return { svg: out.join(""), top: base };
}
