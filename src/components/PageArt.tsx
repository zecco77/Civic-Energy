import { useEffect, useRef } from 'react';

/*
  Hand-engraved line art for the internal page heroes, in the same style as the home hero:
  ink outlines, light vertical hatching, engraved ground, orange energy accents and slow motion.
  One scene per page topic. Transparent background so it sits on the paper colour.
*/

const INK = '#082E29';
const ORANGE = '#FF7500';
const PAPER = '#F6F5EC';

export type ArtKind = 'about' | 'platform' | 'methodology' | 'data' | 'pricing' | 'contractors' | 'smallbiz' | 'agreement' | 'blog' | 'careers' | 'team' | 'contact';

function mulberry(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

type C = CanvasRenderingContext2D;

/* ---------- the drawing kit ---------- */
function kit(b: C, r: () => number) {
  const ln = (x1: number, y1: number, x2: number, y2: number, a = 0.85, w = 0.9, col = INK) => { b.globalAlpha = a; b.lineWidth = w; b.strokeStyle = col; b.beginPath(); b.moveTo(x1, y1); b.lineTo(x2, y2); b.stroke(); };
  const box = (x: number, y: number, w: number, h: number, hatch = 4, a = 0.85) => {
    b.globalAlpha = 1; b.fillStyle = PAPER; b.fillRect(x, y, w, h);
    b.globalAlpha = a; b.lineWidth = 0.9; b.strokeStyle = INK; b.strokeRect(x, y, w, h);
    if (hatch) { b.globalAlpha = 0.17; b.lineWidth = 0.5; for (let xx = x + hatch - 1; xx < x + w - 1; xx += hatch) { b.beginPath(); b.moveTo(xx, y + 2); b.lineTo(xx, y + h); b.stroke(); } }
  };
  const lights = (x: number, y: number, w: number, h: number, p = 0.45) => {
    b.fillStyle = ORANGE; b.globalAlpha = 0.95;
    const n = Math.max(1, Math.round((w * h) / 900));
    for (let k = 0; k < n; k++) if (r() < p) b.fillRect(x + 3 + r() * Math.max(1, w - 7), y + 5 + r() * Math.max(1, h - 10), 2, 2.5);
  };
  const ground = (y: number, x0: number, x1: number) => {
    ln(x0, y, x1, y, 0.8, 1);
    for (let yy = y + 6, k = 0; k < 6; yy += 6, k++) {
      b.globalAlpha = 0.28 - k * 0.04; b.lineWidth = 0.6; b.strokeStyle = INK;
      for (let x = x0 + r() * 20; x < x1; x += 22 + r() * 40) { const l = 8 + r() * 26; b.beginPath(); b.moveTo(x, yy); b.lineTo(Math.min(x1, x + l), yy); b.stroke(); }
    }
  };
  const sunDisc = (x: number, y: number, rad: number) => {
    b.globalAlpha = 1; b.fillStyle = PAPER; b.beginPath(); b.arc(x, y, rad, 0, Math.PI * 2); b.fill();
    b.strokeStyle = ORANGE; b.lineWidth = 1.2; b.stroke();
    b.lineWidth = 0.6; b.globalAlpha = 0.45; for (let rr = rad * 0.35; rr < rad; rr += 4) { b.beginPath(); b.arc(x, y, rr, Math.PI * 0.2, Math.PI); b.stroke(); }
  };
  const skyline = (x0: number, x1: number, base: number, H: number, scale = 1) => {
    let x = x0, han = false, wil = false;
    while (x < x1) {
      const w = (10 + r() * 14) * scale; const c = 1 - Math.abs((x - (x0 + x1) / 2) / ((x1 - x0) / 2));
      let h = H * (0.05 + Math.max(0, c) * 0.16 * (0.4 + r())) * scale; let kind = '';
      if (!han && x > x0 + (x1 - x0) * 0.25) { h = H * 0.3 * scale; kind = 'h'; han = true; }
      else if (!wil && x > x0 + (x1 - x0) * 0.62) { h = H * 0.36 * scale; kind = 'w'; wil = true; }
      const top = base - h; box(x, top, w, h, 4); lights(x, top, w, h);
      b.strokeStyle = INK; b.globalAlpha = 0.85; b.lineWidth = 0.9;
      if (kind === 'h') for (const ax of [0.3, 0.7]) ln(x + w * ax, top, x + w * ax, top - h * 0.2);
      if (kind === 'w') { b.globalAlpha = 0.85; b.strokeRect(x + w * 0.25, top - h * 0.08, w * 0.5, h * 0.08); for (const ax of [0.38, 0.62]) ln(x + w * ax, top - h * 0.08, x + w * ax, top - h * 0.24); }
      x += w + 3 + r() * 5 * scale;
    }
  };
  const tree = (x: number, base: number, s: number) => {
    ln(x, base, x, base - s * 0.9, 0.8, 1);
    b.globalAlpha = 1; b.fillStyle = PAPER; b.beginPath(); b.ellipse(x, base - s * 1.15, s * 0.45, s * 0.55, 0, 0, Math.PI * 2); b.fill();
    b.globalAlpha = 0.8; b.lineWidth = 0.9; b.strokeStyle = INK; b.stroke();
    b.save(); b.clip(); b.globalAlpha = 0.25; b.lineWidth = 0.5; for (let k = -s; k < s; k += 3.5) { b.beginPath(); b.moveTo(x + k, base - s * 1.7); b.lineTo(x + k + s * 0.5, base - s * 0.6); b.stroke(); } b.restore();
  };
  const paper = (x: number, y: number, w: number, h: number, lines = 6) => {
    b.globalAlpha = 1; b.fillStyle = PAPER; b.fillRect(x, y, w, h);
    b.globalAlpha = 0.85; b.lineWidth = 0.9; b.strokeStyle = INK; b.strokeRect(x, y, w, h);
    for (let k = 0; k < lines; k++) { const yy = y + 14 + k * ((h - 24) / lines); ln(x + 10, yy, x + w - 10 - (k % 3 === 2 ? w * 0.3 : r() * w * 0.15), yy, 0.35, 0.7); }
  };
  const cloud = (cx: number, cy: number, w: number, a = 0.5) => {
    b.strokeStyle = INK; b.lineWidth = 0.9; b.globalAlpha = a;
    b.beginPath(); b.moveTo(cx - w / 2, cy); b.lineTo(cx + w / 2, cy);
    b.moveTo(cx - w / 2, cy); b.arc(cx - w * 0.28, cy, w * 0.22, Math.PI, Math.PI * 1.9);
    b.arc(cx + w * 0.02, cy - w * 0.08, w * 0.24, Math.PI * 1.15, Math.PI * 1.95);
    b.arc(cx + w * 0.3, cy, w * 0.2, Math.PI * 1.2, Math.PI * 2); b.stroke();
    b.globalAlpha = a * 0.35; for (let k = 1; k < 4; k++) { b.beginPath(); b.moveTo(cx - w * 0.4, cy - k * 4); b.lineTo(cx + w * 0.35, cy - k * 4); b.stroke(); }
  };
  return { ln, box, lights, ground, sunDisc, skyline, tree, paper, cloud };
}

/* moving bits, drawn every frame */
function rays(c: C, x: number, y: number, rad: number, t: number) {
  c.save(); c.translate(x, y); c.rotate(t * 0.05); c.strokeStyle = ORANGE; c.globalAlpha = 0.55; c.lineWidth = 1;
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * rad * 1.35, Math.sin(a) * rad * 1.35); c.lineTo(Math.cos(a) * rad * (k % 2 ? 1.6 : 1.85), Math.sin(a) * rad * (k % 2 ? 1.6 : 1.85)); c.stroke(); }
  c.restore();
}
function blades(c: C, x: number, y: number, len: number, a0: number) {
  for (let k = 0; k < 3; k++) { const a = a0 + (k * Math.PI * 2) / 3; const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len; c.strokeStyle = INK; c.globalAlpha = 0.85; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); c.strokeStyle = ORANGE; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + Math.cos(a) * len * 0.84, y + Math.sin(a) * len * 0.84); c.lineTo(ex, ey); c.stroke(); }
  c.globalAlpha = 1; c.fillStyle = ORANGE; c.beginPath(); c.arc(x, y, 1.8, 0, Math.PI * 2); c.fill();
}
function dot(c: C, x: number, y: number, rad = 2.6) { c.globalAlpha = 0.25; c.fillStyle = ORANGE; c.beginPath(); c.arc(x, y, rad * 2.4, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill(); }
function check(c: C, x: number, y: number, s: number, p = 1) {
  c.globalAlpha = 1; c.fillStyle = PAPER; c.beginPath(); c.arc(x, y, s, 0, Math.PI * 2); c.fill(); c.strokeStyle = ORANGE; c.lineWidth = 1.3; c.stroke();
  c.beginPath(); c.moveTo(x - s * 0.45, y); const mx = x - s * 0.1, my = y + s * 0.35; const ex = x + s * 0.5, ey = y - s * 0.4;
  if (p < 0.5) { const q = p / 0.5; c.lineTo(x - s * 0.45 + (mx - (x - s * 0.45)) * q, y + (my - y) * q); } else { c.lineTo(mx, my); const q = (p - 0.5) / 0.5; c.lineTo(mx + (ex - mx) * q, my + (ey - my) * q); }
  c.stroke();
}
function bez(p0: number[], p1: number[], p2: number[], p3: number[], t: number) { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; }

type Scene = { base: (b: C, W: number, H: number, r: () => number) => any; tick: (c: C, W: number, H: number, t: number, s: any) => void };

/* ---------- scenes ---------- */
const SCENES: Record<ArtKind, Scene> = {
  // Chicago from the lake: the place we work, run on clean energy
  about: {
    base(b, W, H, r) {
      const k = kit(b, r); const g = H * 0.8;
      k.sunDisc(W * 0.78, H * 0.2, H * 0.06); k.cloud(W * 0.32, H * 0.24, W * 0.16);
      for (let y = g + 5; y < H * 0.95; y += 6) { b.globalAlpha = 0.3; b.strokeStyle = INK; b.lineWidth = 0.6; for (let x = 0; x < W * 0.38; x += 30 + r() * 40) { b.beginPath(); b.moveTo(x, y); b.lineTo(x + 10 + r() * 30, y); b.stroke(); } }
      k.ln(0, g, W, g, 0.8, 1);
      const tw = [W * 0.08, W * 0.17, W * 0.26].map((x, i) => { const th = H * (0.26 + i * 0.03); k.ln(x, g, x, g - th, 0.85, 0.9); return { x, y: g - th, len: th * 0.45, sp: 0.5 + r() * 0.4, a: r() * 6 }; });
      k.skyline(W * 0.36, W * 0.97, g, H);
      return { sun: [W * 0.78, H * 0.2, H * 0.06], tw };
    },
    tick(c, W, H, t, s) { rays(c, s.sun[0], s.sun[1], s.sun[2], t); for (const b of s.tw) blades(c, b.x, b.y, b.len, b.a + t * b.sp); },
  },
  // How it works: four stops on one road, ending at a building that pays less
  platform: {
    base(b, W, H, r) {
      const k = kit(b, r); const g = H * 0.86;
      k.ground(g, 0, W);
      const P = [[W * 0.06, g - 8], [W * 0.2, H * 0.02], [W * 0.62, H * 0.0], [W * 0.74, g - 8]];
      b.setLineDash([5, 5]);
      for (const off of [-5, 5]) { b.globalAlpha = 0.55; b.strokeStyle = INK; b.lineWidth = 0.9; b.beginPath(); for (let i = 0; i <= 60; i++) { const [x, y] = bez(P[0], P[1], P[2], P[3], i / 60); i ? b.lineTo(x, y + off) : b.moveTo(x, y + off); } b.stroke(); }
      b.setLineDash([]);
      // the building at the end of the road
      k.box(W * 0.78, H * 0.3, W * 0.13, g - H * 0.3, 4); k.lights(W * 0.78, H * 0.3, W * 0.13, g - H * 0.3, 0.6);
      k.box(W * 0.9, H * 0.48, W * 0.08, g - H * 0.48, 4);
      k.tree(W * 0.02, g, H * 0.07); k.tree(W * 0.42, g, H * 0.08); k.tree(W * 0.52, g, H * 0.06);
      const stops = [0.1, 0.36, 0.64, 0.9].map((tt) => bez(P[0], P[1], P[2], P[3], tt));
      const icons = ['search', 'list', 'wrench', 'check'];
      stops.forEach(([x, y], i) => {
        b.globalAlpha = 1; b.fillStyle = PAPER; b.beginPath(); b.arc(x, y, 15, 0, Math.PI * 2); b.fill(); b.globalAlpha = 0.9; b.strokeStyle = INK; b.lineWidth = 1; b.stroke();
        b.lineWidth = 1.1; b.beginPath();
        if (icons[i] === 'search') { b.arc(x - 2, y - 2, 5, 0, Math.PI * 2); b.moveTo(x + 2, y + 2); b.lineTo(x + 7, y + 7); }
        if (icons[i] === 'list') { for (const dy of [-5, 0, 5]) { b.moveTo(x - 6, y + dy); b.lineTo(x - 5, y + dy); b.moveTo(x - 2, y + dy); b.lineTo(x + 7, y + dy); } }
        if (icons[i] === 'wrench') { b.moveTo(x - 6, y + 6); b.lineTo(x + 2, y - 2); b.arc(x + 4, y - 4, 3.5, Math.PI * 0.75, Math.PI * 2.25); }
        if (icons[i] === 'check') { b.moveTo(x - 6, y); b.lineTo(x - 2, y + 4); b.lineTo(x + 6, y - 5); }
        b.stroke();
        b.globalAlpha = 0.55; b.fillStyle = INK; b.font = '10px "Geist Mono", ui-monospace, monospace'; b.textAlign = 'center'; b.fillText(`0${i + 1}`, x, y + 30);
      });
      return { P, stops };
    },
    tick(c, W, H, t, s) {
      const p = (t * 0.09) % 1; const [x, y] = bez(s.P[0], s.P[1], s.P[2], s.P[3], p); dot(c, x, y, 3);
      const stopT = [0.1, 0.36, 0.64, 0.9];
      stopT.forEach((st: number, i: number) => { if (p > st) { const [sx, sy] = s.stops[i]; c.globalAlpha = Math.max(0, 1 - (p - st) * 3); c.strokeStyle = ORANGE; c.lineWidth = 1.2; c.beginPath(); c.arc(sx, sy, 15 + (p - st) * 60, 0, Math.PI * 2); c.stroke(); } });
    },
  },
  // How we estimate: a building, its reading on a dial, and the bill it becomes
  methodology: {
    base(b, W, H, r) {
      const k = kit(b, r); const g = H * 0.86; k.ground(g, 0, W);
      k.box(W * 0.06, H * 0.22, W * 0.2, g - H * 0.22, 5); k.lights(W * 0.06, H * 0.22, W * 0.2, g - H * 0.22, 0.7);
      k.box(W * 0.24, H * 0.42, W * 0.1, g - H * 0.42, 4);
      // dial
      const cx = W * 0.58, cy = H * 0.56, R = H * 0.24;
      b.globalAlpha = 1; b.fillStyle = PAPER; b.beginPath(); b.arc(cx, cy, R, Math.PI, 0); b.closePath(); b.fill();
      b.globalAlpha = 0.85; b.strokeStyle = INK; b.lineWidth = 1; b.stroke();
      b.globalAlpha = 0.6; b.lineWidth = 0.6; b.beginPath(); b.arc(cx, cy, R * 0.8, Math.PI, 0); b.stroke();
      for (let i = 0; i <= 20; i++) { const a = Math.PI + (i / 20) * Math.PI; const l = i % 5 ? 0.9 : 0.82; k.ln(cx + Math.cos(a) * R * l, cy + Math.sin(a) * R * l, cx + Math.cos(a) * R * 0.97, cy + Math.sin(a) * R * 0.97, 0.7, i % 5 ? 0.6 : 1); }
      b.globalAlpha = 0.9; b.strokeStyle = ORANGE; b.lineWidth = 3; b.beginPath(); b.arc(cx, cy, R * 0.9, Math.PI * 1.75, Math.PI * 2); b.stroke();
      b.globalAlpha = 0.5; b.fillStyle = INK; b.font = '10px "Geist Mono", ui-monospace, monospace'; b.textAlign = 'center'; b.fillText('ENERGY STAR', cx, cy - R * 0.35); b.fillText('75', cx + Math.cos(Math.PI * 1.75) * R * 1.12, cy + Math.sin(Math.PI * 1.75) * R * 1.12);
      k.ln(cx - R - 8, cy, cx + R + 8, cy, 0.85, 1);
      // the bill
      const bx = W * 0.76, by = H * 0.2, bw = W * 0.19, bh = H * 0.6; k.paper(bx, by, bw, bh, 3);
      const bars = [0.5, 0.62, 0.55, 0.8, 0.7, 0.46]; bars.forEach((v, i) => { const x = bx + 12 + i * ((bw - 24) / 6), w = (bw - 24) / 6 - 4; const h = v * bh * 0.45; k.box(x, by + bh - 14 - h, w, h, 3, 0.7); });
      b.globalAlpha = 0.8; b.fillStyle = ORANGE; b.fillRect(bx + 10, by + bh * 0.33, bw * 0.35, 2);
      // a dashed wire from building to dial
      b.setLineDash([3, 4]); k.ln(W * 0.26, H * 0.5, cx - R, cy - 4, 0.5, 0.8); k.ln(cx + R, cy - 4, bx, by + bh * 0.4, 0.5, 0.8); b.setLineDash([]);
      return { cx, cy, R, wire: [[W * 0.26, H * 0.5], [cx - R, cy - 4]], wire2: [[cx + R, cy - 4], [bx, by + bh * 0.4]] };
    },
    tick(c, W, H, t, s) {
      const a = Math.PI + Math.PI * (0.32 + 0.06 * Math.sin(t * 0.8));
      c.globalAlpha = 0.95; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(s.cx, s.cy); c.lineTo(s.cx + Math.cos(a) * s.R * 0.78, s.cy + Math.sin(a) * s.R * 0.78); c.stroke();
      c.fillStyle = ORANGE; c.beginPath(); c.arc(s.cx, s.cy, 3.5, 0, Math.PI * 2); c.fill();
      for (const [w, off] of [[s.wire, 0], [s.wire2, 0.5]] as any) { const p = (t * 0.25 + off) % 1; dot(c, w[0][0] + (w[1][0] - w[0][0]) * p, w[0][1] + (w[1][1] - w[0][1]) * p, 2.2); }
    },
  },
  // Data sources: the city, the utility and your bills all feed one building
  data: {
    base(b, W, H, r) {
      const k = kit(b, r); const g = H * 0.88; k.ground(g, 0, W);
      // utility pole
      const px = W * 0.1; k.ln(px, g, px, H * 0.18, 0.9, 1.4); k.ln(px - 22, H * 0.22, px + 22, H * 0.22, 0.9, 1.2); k.ln(px - 16, H * 0.29, px + 16, H * 0.29, 0.9, 1.2);
      for (const dx of [-20, 20, -14, 14]) { b.globalAlpha = 1; b.fillStyle = INK; b.fillRect(px + dx - 1.5, (Math.abs(dx) === 20 ? H * 0.22 : H * 0.29) - 4, 3, 4); }
      // bills stack
      for (let i = 2; i >= 0; i--) k.paper(W * 0.2 + i * 6, H * 0.56 - i * 6, W * 0.13, H * 0.26, 4);
      // city map grid with pin
      const mx = W * 0.07, my = H * 0.04, mw = W * 0.3, mh = H * 0.13;
      b.globalAlpha = 1; b.fillStyle = PAPER; b.fillRect(mx, my, mw, mh); b.globalAlpha = 0.8; b.strokeStyle = INK; b.lineWidth = 0.9; b.strokeRect(mx, my, mw, mh);
      for (let x = mx + 10; x < mx + mw; x += 12) k.ln(x, my, x, my + mh, 0.18, 0.5); for (let y = my + 8; y < my + mh; y += 10) k.ln(mx, y, mx + mw, y, 0.18, 0.5);
      // the building that receives it all
      const bx = W * 0.66, bw = W * 0.18; k.box(bx, H * 0.16, bw, g - H * 0.16, 5); k.lights(bx, H * 0.16, bw, g - H * 0.16, 0.6); k.box(bx + bw, H * 0.4, W * 0.1, g - H * 0.4, 4);
      const end = [bx, H * 0.46];
      const curves = [[[px + 22, H * 0.22], [W * 0.35, H * 0.12], [W * 0.5, H * 0.5], end], [[W * 0.35, H * 0.62], [W * 0.45, H * 0.7], [W * 0.55, H * 0.42], end], [[mx + mw, my + mh / 2], [W * 0.5, my], [W * 0.55, H * 0.35], end]];
      b.setLineDash([3, 4]); for (const cv of curves) { b.globalAlpha = 0.5; b.strokeStyle = INK; b.lineWidth = 0.9; b.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = bez(cv[0], cv[1], cv[2], cv[3], i / 40); i ? b.lineTo(x, y) : b.moveTo(x, y); } b.stroke(); } b.setLineDash([]);
      k.tree(W * 0.95, g, H * 0.06);
      return { curves, pin: [mx + mw * 0.62, my + mh * 0.55] };
    },
    tick(c, W, H, t, s) {
      s.curves.forEach((cv: number[][], i: number) => { const p = (t * 0.18 + i * 0.33) % 1; const [x, y] = bez(cv[0], cv[1], cv[2], cv[3], p); dot(c, x, y, 2.3); });
      const [x, y] = s.pin; const bob = Math.sin(t * 2) * 2;
      c.globalAlpha = 1; c.fillStyle = ORANGE; c.beginPath(); c.arc(x, y - 9 + bob, 5, Math.PI, 0); c.lineTo(x, y + bob); c.closePath(); c.fill();
      c.fillStyle = PAPER; c.beginPath(); c.arc(x, y - 9 + bob, 2, 0, Math.PI * 2); c.fill();
    },
  },
  // Pricing: a scale, savings outweighing the cost
  pricing: {
    base(b, W, H, r) {
      const k = kit(b, r); const g = H * 0.88; k.ground(g, 0, W);
      const cx = W * 0.5; k.ln(cx, g, cx, H * 0.2, 0.9, 1.6);
      b.globalAlpha = 1; b.fillStyle = PAPER; b.beginPath(); b.moveTo(cx - 40, g); b.lineTo(cx + 40, g); b.lineTo(cx + 14, g - 22); b.lineTo(cx - 14, g - 22); b.closePath(); b.fill(); b.globalAlpha = 0.85; b.strokeStyle = INK; b.lineWidth = 1; b.stroke();
      b.save(); b.clip(); for (let x = cx - 40; x < cx + 40; x += 4) k.ln(x, g - 22, x, g, 0.2, 0.5); b.restore();
      k.tree(W * 0.08, g, H * 0.07); k.tree(W * 0.92, g, H * 0.08);
      k.skyline(W * 0.62, W * 0.98, g, H, 0.55);
      return { cx, top: H * 0.2 };
    },
    tick(c, W, H, t, s) {
      const tilt = 0.09 + Math.sin(t * 0.7) * 0.025; const L = W * 0.3; const cx = s.cx, cy = s.top;
      const lx = cx - Math.cos(tilt) * L, ly = cy - Math.sin(tilt) * L, rx = cx + Math.cos(tilt) * L, ry = cy + Math.sin(tilt) * L;
      c.globalAlpha = 0.95; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(lx, ly); c.lineTo(rx, ry); c.stroke();
      c.fillStyle = ORANGE; c.beginPath(); c.arc(cx, cy, 4, 0, Math.PI * 2); c.fill();
      const pan = (x: number, y: number, label: 'cost' | 'save') => {
        const d = H * 0.26; c.globalAlpha = 0.7; c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 34, y + d); c.moveTo(x, y); c.lineTo(x + 34, y + d); c.stroke();
        c.globalAlpha = 1; c.fillStyle = PAPER; c.beginPath(); c.ellipse(x, y + d, 40, 7, 0, 0, Math.PI); c.closePath(); c.fill(); c.globalAlpha = 0.9; c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
        if (label === 'cost') { for (let i = 0; i < 3; i++) { c.globalAlpha = 1; c.fillStyle = PAPER; c.beginPath(); c.ellipse(x, y + d - 4 - i * 5, 13, 4, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 0.85; c.strokeStyle = INK; c.stroke(); } }
        else { const bx = x - 14, by = y + d - 44; c.globalAlpha = 1; c.fillStyle = PAPER; c.fillRect(bx, by, 28, 40); c.globalAlpha = 0.9; c.strokeStyle = INK; c.strokeRect(bx, by, 28, 40); c.globalAlpha = 0.18; for (let xx = bx + 4; xx < bx + 28; xx += 4) { c.beginPath(); c.moveTo(xx, by + 2); c.lineTo(xx, by + 40); c.stroke(); } check(c, x + 20, by - 4, 9, 1); }
      };
      pan(lx, ly, 'cost'); pan(rx, ry, 'save');
    },
  },
  // Contractors: a building under repair, crane and scaffold
  contractors: {
    base(b, W, H, r) {
      const k = kit(b, r); const g = H * 0.88; k.ground(g, 0, W);
      const bx = W * 0.42, bw = W * 0.3, top = H * 0.3; k.box(bx, top, bw, g - top, 5); k.lights(bx, top, bw, g - top, 0.5);
      // scaffold
      for (let x = bx - 10; x <= bx + bw * 0.55; x += 22) k.ln(x, g, x, top + 20, 0.75, 0.9);
      for (let y = g - 26; y > top + 20; y -= 26) { k.ln(bx - 10, y, bx + bw * 0.55, y, 0.75, 0.9); k.ln(bx - 10, y, bx + 12, y + 26, 0.35, 0.6); }
      // ladder
      const lx = W * 0.32; k.ln(lx, g, lx + 30, top + 40, 0.85, 1); k.ln(lx + 12, g, lx + 42, top + 40, 0.85, 1); for (let i = 1; i < 10; i++) { const p = i / 10; k.ln(lx + 30 * p, g - (g - top - 40) * p, lx + 12 + 30 * p, g - (g - top - 40) * p, 0.7, 0.8); }
      // crane mast
      const mx = W * 0.85, mt = H * 0.1; k.ln(mx, g, mx, mt, 0.9, 1); k.ln(mx + 12, g, mx + 12, mt, 0.9, 1);
      for (let y = g; y > mt; y -= 16) { k.ln(mx, y, mx + 12, y - 16, 0.5, 0.7); k.ln(mx, y, mx + 12, y, 0.5, 0.7); }
      k.ln(W * 0.36, mt, W * 0.97, mt, 0.9, 1); k.ln(W * 0.36, mt + 8, mx, mt + 8, 0.6, 0.7);
      for (let x = W * 0.36; x < mx; x += 14) k.ln(x, mt, x + 7, mt + 8, 0.45, 0.6);
      k.box(W * 0.9, mt + 4, W * 0.06, 16, 3);
      // tools on the ground
      k.ln(W * 0.08, g - 4, W * 0.2, g - 4, 0.85, 2.2); b.globalAlpha = 0.9; b.strokeStyle = INK; b.lineWidth = 2; b.beginPath(); b.arc(W * 0.215, g - 6, 5, Math.PI * 0.4, Math.PI * 2.1); b.stroke();
      return { hookX: W * 0.5, mt };
    },
    tick(c, W, H, t, s) {
      const sw = Math.sin(t * 0.8) * 0.08; const len = H * 0.18; const x = s.hookX + Math.sin(sw) * len, y = s.mt + 8 + Math.cos(sw) * len;
      c.globalAlpha = 0.85; c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.moveTo(s.hookX, s.mt + 8); c.lineTo(x, y); c.stroke();
      c.globalAlpha = 1; c.fillStyle = PAPER; c.fillRect(x - 16, y, 32, 12); c.strokeStyle = ORANGE; c.lineWidth = 1.2; c.strokeRect(x - 16, y, 32, 12);
      c.globalAlpha = 0.5; for (let xx = x - 12; xx < x + 16; xx += 4) { c.beginPath(); c.moveTo(xx, y + 2); c.lineTo(xx, y + 12); c.stroke(); }
    },
  },
  // Small business and home: a storefront and a two-flat on one street
  smallbiz: {
    base(b, W, H, r) {
      const k = kit(b, r); const g = H * 0.86; k.ground(g, 0, W);
      // storefront
      const sx = W * 0.06, sw = W * 0.38, st = H * 0.32; k.box(sx, st, sw, g - st, 0);
      const aw = st + (g - st) * 0.3;
      b.globalAlpha = 1; b.fillStyle = PAPER; b.beginPath(); b.moveTo(sx - 8, aw); b.lineTo(sx + sw + 8, aw); b.lineTo(sx + sw, aw - 22); b.lineTo(sx, aw - 22); b.closePath(); b.fill(); b.globalAlpha = 0.85; b.strokeStyle = INK; b.lineWidth = 1; b.stroke();
      for (let x = sx; x < sx + sw; x += 16) { b.globalAlpha = 0.9; b.fillStyle = ORANGE; b.globalAlpha = 0.18; b.fillRect(x, aw - 22, 8, 22); }
      for (let i = 0; i < 12; i++) { b.globalAlpha = 0.8; b.strokeStyle = INK; b.beginPath(); b.arc(sx - 8 + 6 + i * ((sw + 16) / 12), aw, (sw + 16) / 24, 0, Math.PI); b.stroke(); }
      k.box(sx + 14, aw + 18, sw * 0.5, g - aw - 18, 0); k.box(sx + sw * 0.66, aw + 18, sw * 0.24, g - aw - 18, 4);
      b.globalAlpha = 0.5; b.fillStyle = INK; b.font = '11px "Geist Mono", ui-monospace, monospace'; b.textAlign = 'center'; b.fillText('OPEN', sx + 14 + sw * 0.25, aw + 40);
      k.ln(sx, st + 18, sx + sw, st + 18, 0.5, 0.7);
      // two-flat
      const hx = W * 0.56, hw = W * 0.3, ht = H * 0.16; k.box(hx, ht, hw, g - ht, 5);
      b.globalAlpha = 1; b.fillStyle = PAPER; b.beginPath(); b.moveTo(hx - 6, ht); b.lineTo(hx + hw + 6, ht); b.lineTo(hx + hw + 6, ht - 10); b.lineTo(hx - 6, ht - 10); b.closePath(); b.fill(); b.globalAlpha = 0.85; b.strokeStyle = INK; b.stroke();
      const wins: number[][] = [];
      for (const fy of [ht + 22, ht + (g - ht) * 0.5]) for (const fx of [hx + 14, hx + hw * 0.4, hx + hw * 0.7]) { k.box(fx, fy, hw * 0.16, (g - ht) * 0.22, 0); k.ln(fx + hw * 0.08, fy, fx + hw * 0.08, fy + (g - ht) * 0.22, 0.5, 0.6); wins.push([fx, fy, hw * 0.16, (g - ht) * 0.22]); }
      for (let i = 0; i < 4; i++) k.ln(hx + hw * 0.35 - i * 6, g - i * 7, hx + hw * 0.65 + i * 6, g - i * 7, 0.7, 0.9);
      // street lamp and tree
      const lx = W * 0.5; k.ln(lx, g, lx, H * 0.3, 0.9, 1.2); k.ln(lx, H * 0.3, lx + 16, H * 0.3, 0.9, 1.2);
      k.tree(W * 0.94, g, H * 0.08);
      return { wins, lamp: [lx + 16, H * 0.3 + 6] };
    },
    tick(c, W, H, t, s) {
      const [x, y] = s.lamp; const gl = 0.25 + 0.08 * Math.sin(t * 1.6);
      const gr = c.createRadialGradient(x, y, 1, x, y, 46); gr.addColorStop(0, `rgba(255,140,40,${gl})`); gr.addColorStop(1, 'rgba(255,140,40,0)'); c.globalAlpha = 1; c.fillStyle = gr; c.fillRect(x - 50, y - 50, 100, 100);
      c.fillStyle = ORANGE; c.beginPath(); c.arc(x, y, 3.5, 0, Math.PI * 2); c.fill();
      s.wins.forEach((w: number[], i: number) => { const on = Math.sin(t * 0.5 + i * 1.7) > 0.2; if (on) { c.globalAlpha = 0.16; c.fillStyle = ORANGE; c.fillRect(w[0] + 1, w[1] + 1, w[2] - 2, w[3] - 2); } });
    },
  },
  // Agreement: a page signed, sealed with a check
  agreement: {
    base(b, W, H, r) {
      const k = kit(b, r);
      b.save(); b.translate(W * 0.5, H * 0.5); b.rotate(-0.05);
      const pw = Math.min(W * 0.5, H * 0.62), ph = H * 0.82;
      for (let i = 2; i >= 1; i--) { b.globalAlpha = 1; b.fillStyle = PAPER; b.fillRect(-pw / 2 + i * 8, -ph / 2 + i * 8, pw, ph); b.globalAlpha = 0.45; b.strokeStyle = INK; b.lineWidth = 0.8; b.strokeRect(-pw / 2 + i * 8, -ph / 2 + i * 8, pw, ph); }
      k.paper(-pw / 2, -ph / 2, pw, ph, 0);
      b.globalAlpha = 0.7; b.fillStyle = INK; b.font = '10px "Geist Mono", ui-monospace, monospace'; b.textAlign = 'left'; b.fillText('SHARED SAVINGS AGREEMENT', -pw / 2 + 16, -ph / 2 + 26);
      for (let i = 0; i < 9; i++) { const y = -ph / 2 + 48 + i * 15; k.ln(-pw / 2 + 16, y, pw / 2 - 16 - (i % 4 === 3 ? pw * 0.35 : r() * 20), y, 0.3, 0.7); }
      b.globalAlpha = 0.85; b.fillStyle = ORANGE; b.fillRect(-pw / 2 + 16, -ph / 2 + 48 + 3 * 15 - 1, pw * 0.4, 1.6);
      k.ln(-pw / 2 + 16, ph / 2 - 40, -pw / 2 + 16 + pw * 0.5, ph / 2 - 40, 0.7, 0.8);
      b.globalAlpha = 0.5; b.fillStyle = INK; b.fillText('OWNER', -pw / 2 + 16, ph / 2 - 26);
      b.restore();
      // pen
      b.save(); b.translate(W * 0.83, H * 0.62); b.rotate(0.7); k.box(-5, -70, 10, 80, 3); b.globalAlpha = 0.9; b.strokeStyle = INK; b.beginPath(); b.moveTo(-5, 10); b.lineTo(0, 22); b.lineTo(5, 10); b.stroke(); b.restore();
      return { pw, ph };
    },
    tick(c, W, H, t, s) {
      const cyc = (t * 0.22) % 1; const p = Math.min(1, cyc / 0.55);
      c.save(); c.translate(W * 0.5, H * 0.5); c.rotate(-0.05);
      const x0 = -s.pw / 2 + 20, y0 = s.ph / 2 - 46, len = s.pw * 0.44;
      c.globalAlpha = 0.95; c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath();
      for (let i = 0; i <= 80 * p; i++) { const u = i / 80; const x = x0 + u * len, y = y0 + Math.sin(u * 22) * 6 * (1 - u * 0.6) - Math.sin(u * 5) * 4; i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
      if (cyc > 0.6) { const q = Math.min(1, (cyc - 0.6) / 0.15); const sx = s.pw / 2 - 40, sy = s.ph / 2 - 50; c.globalAlpha = 1; c.fillStyle = PAPER; c.beginPath(); c.arc(sx, sy, 22, 0, Math.PI * 2); c.fill(); c.strokeStyle = ORANGE; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.arc(sx, sy, 17, 0, Math.PI * 2); c.stroke(); check(c, sx, sy, 11, q); }
      c.restore();
    },
  },
  // Library: an open book with the city rising from its pages
  blog: {
    base(b, W, H, r) {
      const k = kit(b, r); const cx = W * 0.5, by = H * 0.78, pw = W * 0.36;
      k.skyline(cx - pw * 0.8, cx + pw * 0.8, by - 18, H, 0.75);
      k.sunDisc(W * 0.82, H * 0.16, H * 0.05);
      for (const side of [-1, 1]) {
        b.globalAlpha = 1; b.fillStyle = PAPER; b.beginPath(); b.moveTo(cx, by); b.quadraticCurveTo(cx + side * pw * 0.5, by - 30, cx + side * pw, by - 14); b.lineTo(cx + side * pw, by + 40); b.quadraticCurveTo(cx + side * pw * 0.5, by + 22, cx, by + 52); b.closePath(); b.fill();
        b.globalAlpha = 0.85; b.strokeStyle = INK; b.lineWidth = 1; b.stroke();
        for (let i = 1; i < 6; i++) { b.globalAlpha = 0.3; b.lineWidth = 0.6; b.beginPath(); b.moveTo(cx + side * 14, by - 8 + i * 9); b.quadraticCurveTo(cx + side * pw * 0.5, by - 30 + i * 9, cx + side * (pw - 14), by - 14 + i * 9); b.stroke(); }
      }
      k.ln(cx, by, cx, by + 52, 0.85, 1);
      for (let i = 0; i < 3; i++) k.ln(cx - pw - 4 + i * 2, by + 44 + i * 4, cx + pw + 4 - i * 2, by + 44 + i * 4, 0.5, 0.7);
      return { sun: [W * 0.82, H * 0.16, H * 0.05] };
    },
    tick(c, W, H, t, s) { rays(c, s.sun[0], s.sun[1], s.sun[2], t); },
  },
  // Careers: a drafting sheet, a building drawn by compass and rule
  careers: {
    base(b, W, H, r) {
      const k = kit(b, r); const x = W * 0.12, y = H * 0.1, w = W * 0.76, h = H * 0.78;
      k.paper(x, y, w, h, 0);
      for (let gx = x + 16; gx < x + w; gx += 16) k.ln(gx, y, gx, y + h, 0.08, 0.5); for (let gy = y + 16; gy < y + h; gy += 16) k.ln(x, gy, x + w, gy, 0.08, 0.5);
      const fx = x + w * 0.18, fw = w * 0.36, fb = y + h - 30, ft = y + h * 0.22;
      b.setLineDash([4, 3]); k.ln(fx - 20, fb, fx + fw + 40, fb, 0.6, 0.8); b.setLineDash([]);
      k.box(fx, ft, fw, fb - ft, 0, 0.9); for (let fy = ft + 24; fy < fb - 10; fy += 24) for (let wx = fx + 12; wx < fx + fw - 14; wx += 22) b.strokeRect(wx, fy, 12, 14);
      k.ln(fx - 10, ft - 14, fx - 10, fb, 0.5, 0.6); k.ln(fx - 14, ft - 14, fx - 6, ft - 14, 0.5, 0.6); k.ln(fx - 14, fb, fx - 6, fb, 0.5, 0.6);
      b.globalAlpha = 0.5; b.fillStyle = INK; b.font = '10px "Geist Mono", ui-monospace, monospace'; b.textAlign = 'left'; b.fillText('ELEVATION A', x + 14, y + 20);
      // ruler
      b.save(); b.translate(x + w * 0.62, y + h * 0.72); b.rotate(-0.4); k.box(0, 0, w * 0.34, 18, 0); for (let i = 0; i < 30; i++) k.ln(i * (w * 0.34 / 30), 0, i * (w * 0.34 / 30), i % 5 ? 5 : 9, 0.6, 0.6); b.restore();
      return { cx: x + w * 0.76, cy: y + h * 0.36, R: h * 0.2 };
    },
    tick(c, W, H, t, s) {
      const p = (t * 0.15) % 1; const a0 = -Math.PI * 0.9, a1 = a0 + Math.PI * 1.6 * Math.min(1, p / 0.7);
      c.globalAlpha = 0.9; c.strokeStyle = ORANGE; c.lineWidth = 1.2; c.beginPath(); c.arc(s.cx, s.cy, s.R, a0, a1); c.stroke();
      const ex = s.cx + Math.cos(a1) * s.R, ey = s.cy + Math.sin(a1) * s.R; const hx = (s.cx + ex) / 2 + Math.sin(a1) * -10, hy = (s.cy + ey) / 2 - 46;
      c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.moveTo(s.cx, s.cy); c.lineTo(hx, hy); c.lineTo(ex, ey); c.stroke();
      c.fillStyle = INK; c.beginPath(); c.arc(hx, hy, 3.5, 0, Math.PI * 2); c.fill(); c.fillStyle = ORANGE; c.beginPath(); c.arc(s.cx, s.cy, 2.5, 0, Math.PI * 2); c.fill();
    },
  },
  // Team: a Chicago river bridge, the city behind it
  team: {
    base(b, W, H, r) {
      const k = kit(b, r); const g = H * 0.6;
      k.skyline(W * 0.02, W * 0.98, g, H, 0.9); k.sunDisc(W * 0.14, H * 0.14, H * 0.05);
      // river
      for (let y = g + 4; y < H * 0.96; y += 6) { b.globalAlpha = 0.3; b.strokeStyle = INK; b.lineWidth = 0.6; for (let x = r() * 30; x < W; x += 28 + r() * 40) { b.beginPath(); b.moveTo(x, y); b.lineTo(x + 10 + r() * 28, y); b.stroke(); } }
      // bridge deck and truss
      k.ln(0, g, W, g, 0.7, 0.9);
      const dt = g + 26, d = dt + 16; b.globalAlpha = 1; b.fillStyle = PAPER; b.fillRect(0, dt, W, 16); k.ln(0, dt, W, dt, 0.9, 1); k.ln(0, d, W, d, 0.9, 1);
      for (let x = 0; x < W; x += 16) { k.ln(x, dt, x + 8, d, 0.5, 0.7); k.ln(x + 8, d, x + 16, dt, 0.5, 0.7); }
      for (const tx of [W * 0.3, W * 0.7]) { k.box(tx - 12, dt - 34, 24, 34 + 16 + 30, 3); b.globalAlpha = 0.85; b.strokeStyle = INK; b.beginPath(); b.moveTo(tx - 12, dt - 34); b.lineTo(tx, dt - 46); b.lineTo(tx + 12, dt - 34); b.stroke(); }
      return { sun: [W * 0.14, H * 0.14, H * 0.05], g: dt };
    },
    tick(c, W, H, t, s) { rays(c, s.sun[0], s.sun[1], s.sun[2], t); const x = ((t * 26) % (W + 60)) - 30; c.globalAlpha = 1; c.fillStyle = ORANGE; c.fillRect(x, s.g + 5, 14, 6); },
  },
  // Contact: a letter on its way to a building
  contact: {
    base(b, W, H, r) {
      const k = kit(b, r); const g = H * 0.86; k.ground(g, W * 0.45, W);
      k.box(W * 0.66, H * 0.2, W * 0.2, g - H * 0.2, 5); k.lights(W * 0.66, H * 0.2, W * 0.2, g - H * 0.2, 0.5); k.box(W * 0.86, H * 0.44, W * 0.1, g - H * 0.44, 4);
      b.setLineDash([4, 5]); b.globalAlpha = 0.5; b.strokeStyle = INK; b.lineWidth = 0.9; b.beginPath(); b.moveTo(W * 0.16, H * 0.62); b.bezierCurveTo(W * 0.3, H * 0.1, W * 0.5, H * 0.2, W * 0.66, H * 0.42); b.stroke(); b.setLineDash([]);
      return { P: [[W * 0.16, H * 0.62], [W * 0.3, H * 0.1], [W * 0.5, H * 0.2], [W * 0.66, H * 0.42]] };
    },
    tick(c, W, H, t, s) {
      const p = (t * 0.12) % 1; const [x, y] = bez(s.P[0], s.P[1], s.P[2], s.P[3], p);
      c.save(); c.translate(x, y); c.rotate(-0.15); c.globalAlpha = 1; c.fillStyle = PAPER; c.fillRect(-22, -14, 44, 28); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(-22, -14, 44, 28);
      c.beginPath(); c.moveTo(-22, -14); c.lineTo(0, 3); c.lineTo(22, -14); c.stroke(); c.fillStyle = ORANGE; c.beginPath(); c.arc(0, 3, 3, 0, Math.PI * 2); c.fill(); c.restore();
    },
  },
};

export function PageArt({ kind, seed = 11, className = '' }: { kind: ArtKind; seed?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const canvas = ref.current!, host = wrap.current!; const ctx = canvas.getContext('2d')!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = SCENES[kind];
    let W = 0, H = 0, dpr = 1, base: HTMLCanvasElement | null = null, state: any = null;
    const build = () => {
      W = Math.max(260, host.offsetWidth); H = Math.max(220, host.offsetHeight); dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      base = document.createElement('canvas'); base.width = W * dpr; base.height = H * dpr;
      const b = base.getContext('2d')!; b.scale(dpr, dpr); b.lineCap = 'round'; b.lineJoin = 'round';
      state = scene.base(b, W, H, mulberry(seed));
    };
    let raf = 0, visible = true; const start = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || !base) return;
      const t = reduce ? 4 : (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.drawImage(base, 0, 0, W, H);
      ctx.lineCap = 'round'; scene.tick(ctx, W, H, t, state); ctx.globalAlpha = 1;
    };
    build();
    const ro = new ResizeObserver(() => build()); ro.observe(host);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(host);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [kind, seed]);
  return (
    <div ref={wrap} className={`relative w-full h-full ${className}`} aria-hidden="true">
      <canvas ref={ref} className="absolute inset-0 block" />
    </div>
  );
}

export default PageArt;
