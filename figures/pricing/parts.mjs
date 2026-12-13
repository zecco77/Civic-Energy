// Turning parts of the pricing gearbox, shared by the build and the live page.
import * as k from "../kit/iso-kit.mjs";

export const GEARS = {
  input: { x: -52, y: 0, r: 24, teeth: 30 },
  owner: { x: 2, y: 0, r: 30, teeth: 38 },
  // Civic's gear sits on a stand-off above the input gear and is driven by a 4-unit pinion on the
  // input shaft: 4 / 20 = 0.2 of each turn. The owner's gear meshes with the input: 24 / 30 = 0.8.
  pinion: { x: -52, y: 0, r: 4, teeth: 6, z: 24.4 },
  civic: { x: -52, y: -24, r: 20, teeth: 30, z: 24.4 },
  month: { x: 60, y: 22, r: 18, teeth: 36 },
};
export const TOP = 16, GEAR_H = 4, LIFT = 7;

/** A spur gear outline (concave), turned by `phase`. */
export function gearRing(g, phase) {
  const pts = [];
  const n = g.teeth, ro = g.r, rr = g.r - 2.4;
  for (let i = 0; i < n; i++) {
    const a = phase + (i / n) * Math.PI * 2, w = (Math.PI * 2) / n;
    const at4 = [[rr, a - w * 0.5], [ro, a - w * 0.22], [ro, a + w * 0.22], [rr, a + w * 0.5]];
    for (const [r, b] of at4) pts.push([g.x + Math.cos(b) * r, g.y + Math.sin(b) * r]);
  }
  return pts;
}


export function makeParts(P) {
  const S = (paths, style) => k.solidSvg(paths, style);
  const L = (d, style) => k.lineSvg(d, style);
  function gear(name, phase, { tone = "mid", lit = false } = {}) {
    const g = GEARS[name];
    const z = TOP + 1.6;
    const ringPts = gearRing(g, phase);
  const out = [S(k.extrude(ringPts, z, GEAR_H, P, { convex: false }), { tone, lit, crease: "faint" })];
  // the tooth profile on the top face, as one closed outline
  out.push(L(k.onTop(ringPts, z + GEAR_H, P, true), { tone: lit ? "lit" : "mid" }));
    out.push(L(k.ring(g.x, g.y, g.r - 5, z + GEAR_H, P, 64), { tone: "faint" }));
    // spokes: three lightening holes as closed rings
    for (let i = 0; i < 3; i++) {
      const a = phase + (i / 3) * Math.PI * 2 + 0.5;
      const hr = (g.r - 5) * 0.32;
      if (g.r > 14 && name !== 'civic') out.push(L(k.ring(g.x + Math.cos(a) * (g.r - 5) * 0.55, g.y + Math.sin(a) * (g.r - 5) * 0.55, hr, z + GEAR_H, P, 20), { tone: "lo" }));
    }
    // hub and a pointer mark from hub to the root circle
    out.push(S(k.cylinder(g.x, g.y, 4, z + GEAR_H, 2.4, P, 24), { tone: "mid" }));
    out.push(L(k.ring(g.x, g.y, 1.4, z + GEAR_H + 2.4, P, 14), { tone: "lo" }));
    out.push(L(k.lineOnTop([g.x + Math.cos(phase) * 4, g.y + Math.sin(phase) * 4], [g.x + Math.cos(phase) * (g.r - 5), g.y + Math.sin(phase) * (g.r - 5)], z + GEAR_H, P), { tone: lit ? "lit" : "hi" }));
    return out.join("");
  }
  
  /** The crank on the input gear: the arm turns with it, so it is rebuilt with the gear. */
  function crank(phase) {
    const g = GEARS.input, z = GEARS.pinion.z + GEAR_H;
    const hx = g.x + Math.cos(phase) * 15, hy = g.y + Math.sin(phase) * 15;
    const arm = [[g.x, g.y], [hx, hy]];
    const nx = -Math.sin(phase) * 2.2, ny = Math.cos(phase) * 2.2;
    const ring = [[arm[0][0] + nx, arm[0][1] + ny], [arm[1][0] + nx, arm[1][1] + ny], [arm[1][0] - nx, arm[1][1] - ny], [arm[0][0] - nx, arm[0][1] - ny]];
    return [
      S(k.extrude(ring, z, 2.2, P), { tone: "mid" }),
      S(k.cylinder(hx, hy, 2.6, z + 2.2, 9, P, 20), { tone: "hi", crease: "lo" }),
      L(k.knurl(hx, hy, 2.6, z + 2.2, z + 11.2, 14, P), { tone: "lo" }),
    ].join("");
  }
  
  /** Month wheel: 36 fine teeth, numbered by ticks, with a cam lobe at month 36. */
  function monthWheel(phase) {
    const g = GEARS.month, z = TOP + 1.6;
    const mr = gearRing(g, phase);
  const out = [S(k.extrude(mr, z, 3, P, { convex: false }), { tone: "hi", crease: "lo" }), L(k.onTop(mr, z + 3, P, true), { tone: "mid" })];
    out.push(L(k.ring(g.x, g.y, g.r - 3.2, z + 3, P, 72), { tone: "lo" }));
  const t = k.radialTicks(g.x, g.y, g.r - 3.2, 36, 6, z + 3, [1, 2.4], P, phase + Math.PI / 2);
    out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
    out.push(S(k.cylinder(g.x, g.y, 3.6, z + 3, 2, P, 20), { tone: "mid" }));
    return out.join("");
  }
  
  function pinion(phase) {
    const g = GEARS.pinion;
    return [S(k.cylinder(g.x, g.y, 3, TOP + 1.6 + GEAR_H, g.z - TOP - 1.6 - GEAR_H, P, 20), { tone: "mid", crease: "none" }), S(k.extrude(gearRing(g, phase), g.z, GEAR_H, P, { convex: false }), { tone: "mid", crease: "lo" }), L(k.onTop(gearRing(g, phase), g.z + GEAR_H, P, true), { tone: "mid" })].join("");
  }
  return { gear, crank, monthWheel, pinion };
}
