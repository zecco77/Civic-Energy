// The theodolite's turning parts, shared by the build and the live page.
import * as k from "../kit/iso-kit.mjs";
import * as G from "../kit/lathe.mjs";

export const HEAD_Z = 74; // top of the tripod head plate
export const BASE_TOP = HEAD_Z + 8; // top of the levelling base

/** Alidade and telescope turned by theta about z (theta = the direction the telescope points). */
export function makeHead(P) {
  const S = (p, s) => k.solidSvg(p, s);
  const L = (d, s) => k.lineSvg(d, s);
  const rot = (pts, t) => pts.map(([x, y]) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]);
  return function head(t) {
    const z = BASE_TOP;
    const out = [];
    // turntable plate and ring of degree ticks (the ticks stay fixed with the base, the plate turns)
    out.push(S(k.cylinder(0, 0, 9, z, 3, P, 48, 0.5), { tone: "mid" }));
    // the two standards either side of the telescope axis, and the body between them
    const body = rot([[-6, -5], [6, -5], [6, 5], [-6, 5]], t);
    out.push(S(k.extrude(body, z + 3, 6, P), { tone: "mid" }));
    const stds = [[[-4, -7.5], [4, -7.5], [3, -5], [-3, -5]], [[-4, 7.5], [4, 7.5], [3, 5], [-3, 5]]].map((r) => rot(r, t));
    const axisZ = z + 19;
    // order the standards and telescope by depth: far standard, telescope, near standard
    const sides = stds.map((ring) => ({ ring, d: k.depthOf([ring[0][0], ring[0][1], axisZ], P) })).sort((a, b) => a.d - b.d);
    out.push(S(k.extrude(sides[0].ring, z + 9, 14, P), { tone: "mid" }));
    const dir = [Math.cos(t), Math.sin(t), 0];
    const F = G.frameAlong([-dir[0] * 13, -dir[1] * 13, axisZ], dir);
    out.push(S(G.solidOf([[0, 2.6], [3, 3.2], [8, 3.4], [18, 3.6], [24, 4.4], [27, 4.6]], F, P), { tone: "hi", crease: "lo", lit: true }));
    out.push(S(k.extrude(sides[1].ring, z + 9, 14, P), { tone: "mid" }));
    // vertical circle on the +side standard: a disc along the trunnion axis
    const side = rot([[0, 9.4]], t)[0];
    const n = G.unit3([side[0], side[1], 0]);
    out.push(S(G.disc(0, 1.6, 6.4, G.frameAlong([side[0] - n[0] * 1.6, side[1] - n[1] * 1.6, axisZ], n), P), { tone: "hi", crease: "lo" }));
    // a sight on top of the telescope
    const sx = -dir[0] * 2, sy = -dir[1] * 2;
    out.push(S(k.cylinder(sx, sy, 1, axisZ + 4, 3, P, 12), { tone: "mid" }));
    return out.join("");
  };
}
