import { useEffect, useRef, useState, ReactNode } from 'react';

/*
  Civic hero in the style of an engraved print, in blue ink on cream paper.
  A wind turbine turns on a lakefront hill, the Chicago skyline sits on the horizon,
  city blocks recede in perspective, Lake Michigan shimmers on the left, clouds drift,
  birds cross the sky and cars follow the river path. Cursor speed is the wind.
  Original artwork, drawn live on a canvas.
*/

import { ParkScene, PARK_PAPER } from './HeroPark';
export const W_INK = '#082E29';
export const W_INK_LIGHT = '#6F9184';
export const W_ENERGY = '#FF7500';
const PAPER = '#F6F5EC';

function mulberry(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash(x: number, y: number) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967295; }
function noise(x: number, y: number) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x: number, y: number) => noise(x, y) * 0.6 + noise(x * 2.03 + 11, y * 2.03 + 5) * 0.28 + noise(x * 4.1 + 3, y * 4.1 + 9) * 0.12;

const PHRASES = ['See the fine before it lands.', 'Fix what closes the gap first.', 'New York to Denver, one platform.'];

export function EngravedScene({ seed = 7, className = '' }: { seed?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const canvas = ref.current!, host = wrap.current!;
    const ctx = canvas.getContext('2d')!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, dpr = 1;
    let base: HTMLCanvasElement | null = null, clouds: HTMLCanvasElement | null = null;
    let horizon = 0, vx = 0;
    let turb = { x: 0, y: 0, len: 0 };
    let river: [number, number][] = [];
    let power: [number, number][] = [];
    let leakSpots: { x: number; y: number; s: number }[] = [];
    let sun = { x: 0, y: 0, r: 0 };
    const scan = { i: 0, t: 0, fixed: new Set<number>(), pause: 0 };
    const pulses = Array.from({ length: 6 }, (_, i) => i / 6);
    let shoreAt = (_y: number) => 0;
    const birds = Array.from({ length: 5 }, (_, i) => ({ x: Math.random(), y: 0.08 + Math.random() * 0.22, s: 0.012 + Math.random() * 0.01, ph: Math.random() * 6, sz: 5 + (i % 3) * 2 }));
    const cars = Array.from({ length: 7 }, () => ({ t: Math.random(), v: (0.02 + Math.random() * 0.03) * (Math.random() < 0.5 ? 1 : -1) }));
    let angle = 0, wind = 0.35, lastX = 0, lastY = 0, lastT = performance.now();

    const lineRow = (c: CanvasRenderingContext2D, x0: number, x1: number, y: number, step: number, test: (x: number) => boolean, wob = 0, fy = 0) => {
      c.beginPath(); let on = false;
      for (let x = x0; x <= x1; x += step) {
        const yy = y + (wob ? Math.sin(x * 0.02 + fy) * wob : 0);
        if (test(x)) { if (!on) { c.moveTo(x, yy); on = true; } else c.lineTo(x, yy); } else on = false;
      }
      c.stroke();
    };

    const build = () => {
      W = Math.max(320, host.offsetWidth); H = Math.max(480, host.offsetHeight); dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      const mobile = W < 760;
      horizon = H * (mobile ? 0.66 : 0.63); vx = W * (mobile ? 0.42 : 0.47);
      const r = mulberry(seed);

      base = document.createElement('canvas'); base.width = W * dpr; base.height = H * dpr;
      const b = base.getContext('2d')!; b.scale(dpr, dpr);
      b.fillStyle = PAPER; b.fillRect(0, 0, W, H);
      // warm glow and sun rays
      const sunX = W * 0.66, sunY = -H * 0.05;
      const g = b.createRadialGradient(sunX, sunY + H * 0.2, 10, sunX, sunY + H * 0.2, W * 0.6); g.addColorStop(0, 'rgba(255,214,170,0.55)'); g.addColorStop(0.45, 'rgba(255,236,214,0.35)'); g.addColorStop(1, 'rgba(255,240,225,0)'); b.fillStyle = g; b.fillRect(0, 0, W, H);
      b.save(); b.globalAlpha = 0.05; b.fillStyle = '#ffffff';
      for (let k = 0; k < 9; k++) { const a = 1.2 + k * 0.11; b.beginPath(); b.moveTo(sunX, sunY); b.lineTo(sunX + Math.cos(a) * H * 1.6 - 40, sunY + Math.sin(a) * H * 1.6); b.lineTo(sunX + Math.cos(a + 0.035) * H * 1.6 + 40, sunY + Math.sin(a + 0.035) * H * 1.6); b.fill(); }
      b.restore();
      // sky hatching: fine horizontal lines, fading toward the sun
      b.strokeStyle = W_INK; b.lineWidth = 0.6;
      for (let y = 4; y < horizon - 4; y += 3.2) {
        b.globalAlpha = 0.08 + 0.1 * (y / horizon);
        lineRow(b, 0, W, y, 5, (x) => { const d = Math.hypot(x - sunX, (y - sunY) * 1.4) / W; return fbm(x * 0.006, y * 0.05) > 0.38 + (1 - Math.min(1, d * 1.6)) * 0.45; });
      }
      b.globalAlpha = 1;

      // Lake Michigan on the left: perspective ripple lines up to a curved shore
      const shoreTop = vx - W * 0.1;
      shoreAt = (y: number) => { const k = (y - horizon) / (H - horizon); return shoreTop - k * k * W * 0.55 - k * W * 0.06; };
      for (let y = horizon + 1; y < H; y += 1.1 + (y - horizon) * 0.018) {
        const sx = shoreAt(y); b.globalAlpha = 0.6 + 0.35 * ((y - horizon) / (H - horizon)); b.lineWidth = 0.6 + 0.6 * ((y - horizon) / (H - horizon));
        lineRow(b, 0, sx - 4, y, 3, (x) => noise(x * 0.025, y * 0.35) > 0.22);
      }
      // shore line and beach stipple
      b.globalAlpha = 0.9; b.lineWidth = 1.2; b.beginPath(); for (let y = horizon; y <= H; y += 4) { const x = shoreAt(y); if (y === horizon) b.moveTo(x, y); else b.lineTo(x, y); } b.stroke();
      b.globalAlpha = 0.55; b.fillStyle = W_INK;
      for (let i = 0; i < 900; i++) { const y = horizon + Math.pow(r(), 1.4) * (H - horizon); const x = shoreAt(y) + r() * (6 + (y - horizon) * 0.08); b.fillRect(x, y, 0.9, 0.9); }

      // city blocks in perspective between the shore and the hill
      leakSpots = []; const leakCand: { x: number; y: number; s: number }[] = [];
      const rows: number[] = []; for (let j = 0, y = horizon + 2; y < H + 40; j++) { rows.push(y); y = horizon + 2 + (H - horizon) * 0.018 * Math.pow(1.42, j); }
      const cols = 16; const spread = W * 0.13;
      const xAt = (i: number, y: number) => vx + (i - cols / 2) * spread * ((y - horizon) / (H - horizon));
      for (let j = 0; j < rows.length - 1; j++) {
        const y0 = rows[j], y1 = Math.min(H, rows[j + 1]); const depth = (y0 - horizon) / (H - horizon); const gap = 0.6 + depth * 7;
        for (let i = 0; i < cols; i++) {
          const ax0 = xAt(i, y0) + gap * 0.5, ax1 = xAt(i + 1, y0) - gap * 0.5, bx0 = xAt(i, y1) + gap, bx1 = xAt(i + 1, y1) - gap;
          if (Math.min(ax0, bx0) < shoreAt(y0) + 4 || ax1 < shoreAt(y1)) continue;
          if (y1 - y0 < 1.2) continue;
          const yy0 = y0 + gap * 0.3, yy1 = y1 - gap * 0.3;
          const kind = r(); b.globalAlpha = 0.55 + depth * 0.4; b.lineWidth = 0.5 + depth * 0.7;
          const lerpX = (t: number, y: number) => { const k = (y - y0) / (y1 - y0); const l = ax0 + (bx0 - ax0) * k, rr = ax1 + (bx1 - ax1) * k; return l + (rr - l) * t; };
          if (kind < 0.62 && depth > 0.02) { // buildings standing on the block, some with solar roofs
            const n = Math.max(1, Math.min(4, Math.floor((bx1 - bx0) / (14 + depth * 40))));
            for (let k = 0; k < n; k++) {
              const t0 = k / n + 0.06, t1 = (k + 1) / n - 0.06; const fy = yy0 + (yy1 - yy0) * 0.8;
              const fx0 = lerpX(t0, fy), fx1 = lerpX(t1, fy); const fw = fx1 - fx0; if (fw < 2) continue;
              const bh = fw * (0.5 + r() * 1.6) * (kind < 0.25 ? 1.6 : 1);
              const dx = (vx - (fx0 + fx1) / 2) * 0.06, dy = -(yy1 - yy0) * 0.35;
              // roof
              b.fillStyle = PAPER; b.beginPath(); b.moveTo(fx0, fy - bh); b.lineTo(fx1, fy - bh); b.lineTo(fx1 + dx, fy - bh + dy); b.lineTo(fx0 + dx, fy - bh + dy); b.closePath(); b.fill(); b.stroke();
              const solar = r() < 0.4;
              if (solar) { b.save(); b.strokeStyle = W_ENERGY; b.globalAlpha = 0.95; const cols2 = Math.max(2, Math.round(fw / 4)); for (let q = 1; q < cols2; q++) { const x = fx0 + (fw * q) / cols2; b.beginPath(); b.moveTo(x, fy - bh); b.lineTo(x + dx, fy - bh + dy); b.stroke(); } b.beginPath(); b.moveTo(fx0 + dx * 0.5, fy - bh + dy * 0.5); b.lineTo(fx1 + dx * 0.5, fy - bh + dy * 0.5); b.stroke(); b.restore(); }
              // front face with vertical hatch and windows
              b.fillStyle = PAPER; b.fillRect(fx0, fy - bh, fw, bh); b.strokeRect(fx0, fy - bh, fw, bh);
              b.globalAlpha = 0.35 + depth * 0.35; for (let x = fx0 + 1.2; x < fx1; x += 1.4 + depth * 1.6) { b.beginPath(); b.moveTo(x, fy - bh + 1); b.lineTo(x, fy); b.stroke(); }
              b.globalAlpha = 0.6 + depth * 0.3; b.fillStyle = PAPER;
              if (fw > 8) for (let wy = fy - bh + 3; wy < fy - 3; wy += 3 + depth * 6) for (let wx = fx0 + 2; wx < fx1 - 3; wx += 3 + depth * 6) { b.fillRect(wx, wy, 1 + depth * 2.5, 1 + depth * 3); }
              b.globalAlpha = 0.55 + depth * 0.4;
              if (!solar && depth > 0.22) leakCand.push({ x: fx0 + fw / 2 + dx / 2, y: fy - bh + dy / 2, s: 0.8 + depth * 1.3 });
            }
          } else if (kind < 0.8) { // rows of houses
            const n = Math.max(2, Math.floor((ax1 - ax0) / (6 + depth * 18)));
            for (let k = 0; k < n; k++) {
              const hx0 = lerpX(k / n + 0.02, yy0 + (yy1 - yy0) * 0.35), hx1 = lerpX((k + 1) / n - 0.02, yy0 + (yy1 - yy0) * 0.35), hy = yy0 + (yy1 - yy0) * 0.75, hh = (hx1 - hx0) * 0.55;
              b.fillStyle = PAPER; b.fillRect(hx0, hy - hh, hx1 - hx0, hh);
              b.beginPath(); b.rect(hx0, hy - hh, hx1 - hx0, hh); b.moveTo(hx0 - 1, hy - hh); b.lineTo((hx0 + hx1) / 2, hy - hh * 1.6); b.lineTo(hx1 + 1, hy - hh); b.stroke();
              if (r() < 0.3) { b.save(); b.strokeStyle = W_ENERGY; b.beginPath(); b.moveTo((hx0 + hx1) / 2 + 1, hy - hh * 1.5); b.lineTo(hx1 - 1, hy - hh * 1.08); b.stroke(); b.restore(); }
              for (let yy = hy - hh + 1.5; yy < hy; yy += 1.6 + depth * 1.4) { b.beginPath(); b.moveTo(hx0, yy); b.lineTo(hx1, yy); b.stroke(); }
            }
          } else if (kind < 0.9) { // ground-mounted solar rows
            b.save(); b.strokeStyle = W_ENERGY;
            for (let y = yy0 + 1; y < yy1 - 1; y += 2 + depth * 5) { b.beginPath(); b.moveTo(lerpX(0.05, y), y); b.lineTo(lerpX(0.95, y), y); b.stroke(); b.globalAlpha = 0.4; b.beginPath(); b.moveTo(lerpX(0.05, y + 0.8 + depth * 2), y + 0.8 + depth * 2); b.lineTo(lerpX(0.95, y + 0.8 + depth * 2), y + 0.8 + depth * 2); b.stroke(); b.globalAlpha = 0.9; }
            b.restore();
          } else { // a small park
            b.fillStyle = W_INK;
            for (let k = 0; k < 40 + depth * 200; k++) { const t = r(), y = yy0 + r() * (yy1 - yy0); b.fillRect(lerpX(t, y), y, 0.8, 0.8); }
            for (let k = 0; k < 3; k++) { const t = 0.2 + r() * 0.6, y = yy0 + r() * (yy1 - yy0), rad = 1.5 + depth * 9; b.beginPath(); b.arc(lerpX(t, y), y - rad * 0.4, rad, 0, Math.PI * 2); b.fillStyle = PAPER; b.fill(); b.stroke(); }
          }
          b.globalAlpha = 0.85; b.beginPath(); b.moveTo(ax0, yy0); b.lineTo(ax1, yy0); b.lineTo(bx1, yy1); b.lineTo(bx0, yy1); b.closePath(); b.stroke();
        }
      }

      // pick five leaky buildings spread across the view, scanned from left to right
      for (const c of leakCand.sort(() => r() - 0.5)) { if (c.x < shoreAt(c.y) + 20 || c.x > W * 0.62) continue; if (leakSpots.every((l) => Math.hypot(l.x - c.x, l.y - c.y) > W * 0.08)) leakSpots.push(c); if (leakSpots.length >= 5) break; }
      leakSpots.sort((a2, b2) => a2.x - b2.x);
      // the river path from the viewer to the skyline
      river = [];
      for (let k = 0; k <= 60; k++) { const t = k / 60; const y = H - t * (H - horizon); const x = vx + W * 0.06 * t + Math.sin(t * 5.2) * W * 0.035 * (1 - t) + (1 - t) * W * 0.02; river.push([x, y]); }
      const rw = (t: number) => 1.5 + (1 - t) * W * 0.035;
      b.fillStyle = PAPER; b.beginPath();
      river.forEach(([x, y], k) => { const w = rw(k / 60); if (k === 0) b.moveTo(x - w, y); else b.lineTo(x - w, y); });
      for (let k = 60; k >= 0; k--) { const [x, y] = river[k]; b.lineTo(x + rw(k / 60), y); }
      b.closePath(); b.fill();
      b.globalAlpha = 0.9; b.lineWidth = 1;
      for (const s of [-1, 1]) { b.beginPath(); river.forEach(([x, y], k) => { const xx = x + s * rw(k / 60); if (k === 0) b.moveTo(xx, y); else b.lineTo(xx, y); }); b.stroke(); }
      b.globalAlpha = 0.45; b.lineWidth = 0.6;
      for (let k = 0; k < 60; k++) { const [x, y] = river[k], w = rw(k / 60); for (let q = -0.7; q <= 0.7; q += 0.35) { b.beginPath(); b.moveTo(x + q * w - w * 0.15, y); b.lineTo(x + q * w + w * 0.15, y); b.stroke(); } }

      // skyline on the horizon
      const sk0 = vx - W * 0.03, sk1 = vx + W * 0.22; const tallX = vx + W * 0.05, hanX = vx + W * 0.155;
      b.globalAlpha = 1;
      const tower = (x: number, w: number, h: number, kind: string) => {
        const top = horizon - h;
        b.fillStyle = PAPER; b.fillRect(x, top, w, h);
        b.globalAlpha = 0.85; b.lineWidth = 0.7; b.strokeRect(x, top, w, h);
        b.globalAlpha = 0.6; b.lineWidth = 0.5; for (let xx = x + 1.2; xx < x + w; xx += 1.6) { b.beginPath(); b.moveTo(xx, top + 1); b.lineTo(xx, horizon); b.stroke(); }
        if (h > sh * 0.35) { b.globalAlpha = 0.9; b.fillStyle = W_ENERGY; for (let k = 0; k < 3; k++) if (r() < 0.6) b.fillRect(x + 1 + r() * (w - 3), top + 3 + r() * (h - 6), 1.6, 1.6); b.fillStyle = PAPER; b.globalAlpha = 0.85; }
        if (kind === 'willis') { b.globalAlpha = 0.85; b.strokeRect(x + w * 0.2, top - h * 0.12, w * 0.6, h * 0.12); for (const ax of [0.38, 0.62]) { b.beginPath(); b.moveTo(x + w * ax, top - h * 0.12); b.lineTo(x + w * ax, top - h * 0.3); b.stroke(); } }
        if (kind === 'hancock') { for (const ax of [0.35, 0.65]) { b.beginPath(); b.moveTo(x + w * ax, top); b.lineTo(x + w * ax, top - h * 0.18); b.stroke(); } b.beginPath(); b.moveTo(x, horizon); b.lineTo(x + w * 0.5, top + h * 0.5); b.lineTo(x + w, horizon); b.stroke(); }
        if (kind === 'spire') { b.beginPath(); b.moveTo(x + w / 2, top); b.lineTo(x + w / 2, top - h * 0.25); b.stroke(); }
      };
      const sh = H * (mobile ? 0.08 : 0.11);
      for (let x = sk0; x < sk1;) { const w = 4 + r() * 7; const c = 1 - Math.abs((x - (sk0 + sk1) / 2) / ((sk1 - sk0) / 2)); tower(x, w, sh * (0.15 + c * 0.55 * r() + 0.1), ''); x += w + 0.6; }
      tower(tallX, 11, sh * 1.0, 'willis'); tower(hanX, 9, sh * 0.85, 'hancock'); tower(vx + W * 0.1, 6, sh * 0.78, 'spire');
      b.globalAlpha = 1;

      // the hill on the right with contour hatching
      const hill = (x: number) => { const k = (x - W * 0.58) / (W * 0.42); if (k < 0) return H + 10; const e = Math.min(1, k * 1.6); return H - e * e * (3 - 2 * e) * (H - horizon * 1.02) - Math.sin(k * 7) * 6; };
      b.fillStyle = PAPER; b.beginPath(); b.moveTo(W * 0.58, H); for (let x = W * 0.58; x <= W + 2; x += 4) b.lineTo(x, hill(x)); b.lineTo(W, H); b.closePath(); b.fill();
      b.globalAlpha = 0.95; b.lineWidth = 1.2; b.beginPath(); for (let x = W * 0.58; x <= W + 2; x += 4) { if (x === W * 0.58) b.moveTo(x, hill(x)); else b.lineTo(x, hill(x)); } b.stroke();
      b.lineWidth = 0.6;
      for (let off = 4; off < H * 0.5; off += 3.2) {
        b.globalAlpha = 0.35 + Math.min(0.5, off / (H * 0.6));
        b.beginPath(); let on = false;
        for (let x = W * 0.6; x <= W + 2; x += 3) { const y = hill(x) + off + Math.sin(x * 0.03 + off * 0.2) * 1.5; if (y > H) { on = false; continue; } const keep = fbm(x * 0.01, off * 0.05) > 0.32; if (keep) { if (!on) { b.moveTo(x, y); on = true; } else b.lineTo(x, y); } else on = false; }
        b.stroke();
      }
      // solar farm on the hill: tilted panel rows catching the sun
      for (let row = 0; row < 7; row++) {
        const y0r = horizon * 1.02 + 30 + row * (H - horizon) * 0.12;
        for (let x = W * 0.66 + row * 14; x < W - 10; x += 26 + row * 6) {
          const y = Math.max(hill(x) + 12, y0r + (x - W * 0.66) * 0.05); if (y > H - 8) continue;
          const pw = 18 + row * 5, ph = 6 + row * 1.6;
          b.fillStyle = PAPER; b.beginPath(); b.moveTo(x, y); b.lineTo(x + pw, y - 3); b.lineTo(x + pw + 4, y - 3 - ph); b.lineTo(x + 4, y - ph); b.closePath(); b.fill();
          b.globalAlpha = 1; b.lineWidth = 0.8; b.strokeStyle = W_INK; b.stroke();
          b.strokeStyle = W_ENERGY; b.lineWidth = 0.6; b.globalAlpha = 0.9;
          for (let q = 1; q < 4; q++) { const t = q / 4; b.beginPath(); b.moveTo(x + pw * t, y - 3 * t); b.lineTo(x + 4 + pw * t, y - ph - 3 * t); b.stroke(); }
          b.beginPath(); b.moveTo(x + 2, y - ph / 2); b.lineTo(x + pw + 2, y - 3 - ph / 2); b.stroke();
          b.strokeStyle = W_INK; b.globalAlpha = 0.8; b.beginPath(); b.moveTo(x + pw * 0.3, y - 1); b.lineTo(x + pw * 0.3, y + 3); b.moveTo(x + pw * 0.75, y - 2.4); b.lineTo(x + pw * 0.75, y + 2); b.stroke();
        }
      }
      b.globalAlpha = 1; b.lineWidth = 0.6;

      // an engraved sun: concentric rings and orange rays
      sun = { x: W * (mobile ? 0.78 : 0.66), y: H * (mobile ? 0.36 : 0.15), r: Math.min(W, H) * (mobile ? 0.06 : 0.055) };
      b.fillStyle = PAPER; b.beginPath(); b.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2); b.fill();
      b.strokeStyle = W_ENERGY; b.globalAlpha = 0.9; b.lineWidth = 1.2; b.stroke();
      b.lineWidth = 0.6; b.globalAlpha = 0.55; for (let rr = sun.r * 0.2; rr < sun.r; rr += 2.6) { b.beginPath(); b.arc(sun.x, sun.y, rr, Math.PI * 0.15, Math.PI * 1.1); b.stroke(); }
      b.globalAlpha = 0.8; for (let k = 0; k < 24; k++) { const a2 = (k / 24) * Math.PI * 2, r0 = sun.r * 1.25, r1 = sun.r * (k % 2 ? 1.55 : 1.85); b.beginPath(); b.moveTo(sun.x + Math.cos(a2) * r0, sun.y + Math.sin(a2) * r0); b.lineTo(sun.x + Math.cos(a2) * r1, sun.y + Math.sin(a2) * r1); b.stroke(); }
      b.strokeStyle = W_INK; b.globalAlpha = 1;

      // wind turbine tower on the hill
      const tbx = W * (mobile ? 0.84 : 0.8); const tby = hill(tbx) + 4; const tth = Math.min(H * (mobile ? 0.26 : 0.4), tby - H * (mobile ? 0.5 : 0.34));
      turb = { x: tbx, y: tby - tth, len: tth * (mobile ? 0.5 : 0.58) };
      // power line: pylons stepping from the turbine down the hill toward downtown
      power = [];
      const px0 = tbx - 14, py0 = tby - 4, px1 = vx + W * 0.2, py1 = horizon - 2;
      for (let k = 0; k <= 40; k++) { const t = k / 40; const x = px0 + (px1 - px0) * t; const yl = py0 + (py1 - py0) * t; const sag = Math.sin(((t * 5) % 1) * Math.PI) * (6 - t * 5); power.push([x, yl + sag - 14 * (1 - t)]); }
      b.globalAlpha = 0.75; b.lineWidth = 0.8; b.strokeStyle = W_INK;
      b.beginPath(); power.forEach(([x, y], k) => (k ? b.lineTo(x, y) : b.moveTo(x, y))); b.stroke();
      for (let k = 0; k <= 40; k += 8) { const [x, y] = power[k]; const hgt = 16 - k * 0.3; b.beginPath(); b.moveTo(x - 3, y + hgt); b.lineTo(x, y); b.lineTo(x + 3, y + hgt); b.moveTo(x - 4, y + 1); b.lineTo(x + 4, y + 1); b.stroke(); }
      b.globalAlpha = 1;
      b.globalAlpha = 1; b.fillStyle = PAPER; b.beginPath(); b.moveTo(tbx - 11, tby); b.lineTo(tbx - 4.5, tby - tth); b.lineTo(tbx + 4.5, tby - tth); b.lineTo(tbx + 11, tby); b.closePath(); b.fill();
      b.lineWidth = 1.1; b.stroke(); b.lineWidth = 0.55; b.globalAlpha = 0.7;
      for (let y = tby - tth + 3; y < tby; y += 2.4) { const k = (tby - y) / tth; const hw = 11 - 6.5 * k; b.beginPath(); b.moveTo(tbx - hw * 0.1, y); b.lineTo(tbx + hw, y); b.stroke(); }
      b.globalAlpha = 0.95; b.fillStyle = PAPER; b.beginPath(); b.roundRect(tbx - 8, tby - tth - 7, 22, 10, 3); b.fill(); b.lineWidth = 1; b.stroke();
      b.globalAlpha = 0.6; for (let x = tbx - 6; x < tbx + 13; x += 2) { b.beginPath(); b.moveTo(x, tby - tth - 6); b.lineTo(x, tby - tth + 2); b.stroke(); }
      b.globalAlpha = 1;

      // drifting clouds on a wide strip
      clouds = document.createElement('canvas'); const CW = W * 2; clouds.width = CW * dpr; clouds.height = horizon * 0.75 * dpr;
      const c = clouds.getContext('2d')!; c.scale(dpr, dpr); c.strokeStyle = W_INK;
      const nC = mobile ? 3 : 5;
      const puffs: { x: number; y: number; r: number; base: number }[] = [];
      for (let i = 0; i < nC; i++) {
        const cx = (i + 0.2 + r() * 0.6) * (CW / nC), cy = horizon * (0.18 + r() * 0.22), size = W * (0.05 + r() * 0.05);
        const base = cy + size * 0.45;
        for (let k = 0; k < 7; k++) { const a = (k / 6) * Math.PI; puffs.push({ x: cx + Math.cos(Math.PI - a) * size * (1.6 + r() * 0.4), y: cy - Math.sin(a) * size * (0.5 + r() * 0.35), r: size * (0.45 + r() * 0.35), base }); }
        puffs.push({ x: cx, y: cy, r: size * 0.9, base });
      }
      const inside = (x: number, y: number) => { let v = -1; for (const p of puffs) { if (y > p.base) continue; for (const dx of [-CW, 0, CW]) { const d = Math.hypot(x - p.x - dx, (y - p.y) * 1.25) / p.r; v = Math.max(v, 1 - d); } } return v + (fbm(x * 0.02, y * 0.05) - 0.5) * 0.25; };
      for (let y = 2; y < horizon * 0.75; y += 2.1) {
        c.lineWidth = 0.6; c.globalAlpha = 0.42;
        c.beginPath(); let on = false;
        for (let x = 0; x <= CW; x += 2) { const v = inside(x, y); const yy = y + Math.sin(x * 0.045 + y * 0.3) * 0.9; if (v > 0.06) { if (!on) { c.moveTo(x, yy); on = true; } else c.lineTo(x, yy); } else on = false; }
        c.stroke();
        c.globalAlpha = 0.75; c.fillStyle = W_INK;
        for (let x = 0; x <= CW; x += 2) { const v = inside(x, y); if (v > 0.0 && v < 0.07) c.fillRect(x, y - 0.5, 1.3, 1.3); }
      }
    };

    const drawBlade = (cx: number, cy: number, a: number, len: number) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(len * 0.22, -11, len, -1.6); ctx.lineTo(len, 1.6); ctx.quadraticCurveTo(len * 0.3, 6, 0, 4); ctx.closePath();
      ctx.fillStyle = PAPER; ctx.fill(); ctx.globalAlpha = 1; ctx.lineWidth = 1.1; ctx.strokeStyle = W_INK; ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = W_ENERGY; ctx.beginPath(); ctx.moveTo(len * 0.86, -2.2); ctx.lineTo(len, -1.6); ctx.lineTo(len, 1.6); ctx.lineTo(len * 0.86, 2.6); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.6; ctx.lineWidth = 0.55;
      for (let s = 8; s < len - 6; s += 3.2) { const hw = 7 * (1 - s / len) + 1; ctx.beginPath(); ctx.moveTo(s, -hw); ctx.lineTo(s + 1.5, hw * 0.7); ctx.stroke(); }
      ctx.restore();
    };

    let raf = 0, t0 = performance.now(), visible = true;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || !base || !clouds) return;
      const dt = Math.max(0, Math.min(0.05, (now - t0) / 1000)); t0 = now;
      const t = now / 1000;
      wind += (0.35 - wind) * dt * 0.6;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.drawImage(base, 0, 0, W, H);
      // clouds drift
      const CW = W * 2, off = reduce ? 0 : (t * (6 + wind * 20)) % CW;
      ctx.drawImage(clouds, -off, 0, CW, horizon * 0.75); ctx.drawImage(clouds, CW - off, 0, CW, horizon * 0.75);
      // lake shimmer
      if (!reduce) {
        ctx.strokeStyle = PAPER; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.9;
        for (let k = 0; k < 26; k++) { const y = horizon + 3 + ((k * 37) % 100) / 100 * (H - horizon - 6); const sx = shoreAt(y); const x = ((k * 97 + t * (10 + k % 5 * 6)) % Math.max(10, sx)); const len = 6 + (y - horizon) * 0.08; if (x + len < sx - 4) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke(); } }
      }
      // cars along the river path
      ctx.globalAlpha = 0.9; ctx.fillStyle = W_ENERGY;
      for (const c of cars) {
        if (!reduce) c.t = (c.t + c.v * dt + 1) % 1;
        const k = Math.min(59, Math.floor(c.t * 60)), f = c.t * 60 - k; const [x0, y0] = river[k], [x1, y1] = river[k + 1];
        const x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f; const s = 1 + (1 - c.t) * 4; ctx.fillRect(x + (c.v > 0 ? -s * 1.6 : s * 0.6), y - s * 0.6, s * 1.4, s);
      }
      // the waste: heat shimmering off leaky buildings, then Civic finds and fixes each one
      if (leakSpots.length) {
        if (!reduce) {
          if (scan.pause > 0) { scan.pause -= dt; if (scan.pause <= 0) { scan.fixed.clear(); scan.i = 0; scan.t = 0; } }
          else { scan.t += dt; if (scan.t > 2.2) { scan.fixed.add(scan.i); scan.i++; scan.t = 0; if (scan.i >= leakSpots.length) scan.pause = 2.5; } }
        }
        leakSpots.forEach((sp, i) => {
          if (scan.fixed.has(i)) {
            ctx.globalAlpha = 1; ctx.fillStyle = PAPER; ctx.strokeStyle = W_INK; ctx.lineWidth = 1.2; const rr = 4 + sp.s * 2;
            ctx.beginPath(); ctx.arc(sp.x, sp.y - rr - 3, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(sp.x - rr * 0.45, sp.y - rr - 3); ctx.lineTo(sp.x - rr * 0.1, sp.y - rr * 0.65 - 3); ctx.lineTo(sp.x + rr * 0.5, sp.y - rr * 1.4 - 3); ctx.stroke();
            return;
          }
          ctx.strokeStyle = W_ENERGY; ctx.lineWidth = 1.1;
          for (let w = -1; w <= 1; w++) {
            ctx.beginPath();
            for (let k = 0; k <= 10; k++) { const f = k / 10; const yy = sp.y - 2 - f * 16 * sp.s; const xx = sp.x + w * 3 * sp.s + Math.sin(f * 7 + t * 3 + w + i) * 2 * sp.s; ctx.globalAlpha = 0.9 * (1 - f); if (k === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
            ctx.stroke();
          }
          if (i === scan.i && scan.pause <= 0 && !reduce) {
            const k = Math.min(1, scan.t / 1.6); ctx.globalAlpha = 1 - k * 0.6; ctx.strokeStyle = W_INK; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(sp.x, sp.y - 6, 6 + k * 22 * sp.s, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(sp.x, sp.y - 6, 10 + k * 34 * sp.s, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
          }
        });
        ctx.globalAlpha = 1;
      }
      // sun rays turning slowly
      ctx.save(); ctx.translate(sun.x, sun.y); ctx.rotate(reduce ? 0 : t * 0.05); ctx.strokeStyle = W_ENERGY; ctx.globalAlpha = 0.35; ctx.lineWidth = 1;
      for (let k = 0; k < 12; k++) { const a2 = (k / 12) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a2) * sun.r * 2, Math.sin(a2) * sun.r * 2); ctx.lineTo(Math.cos(a2) * sun.r * 2.4, Math.sin(a2) * sun.r * 2.4); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = 1;
      // energy flowing from the turbine into the city
      ctx.fillStyle = W_ENERGY;
      for (let i = 0; i < pulses.length; i++) {
        if (!reduce) pulses[i] = (((pulses[i] + dt * (0.12 + wind * 0.08)) % 1) + 1) % 1;
        const k = Math.min(39, Math.floor(pulses[i] * 40)), f = pulses[i] * 40 - k; const [x0, y0] = power[k], [x1, y1] = power[k + 1];
        const x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f;
        ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
      }
      // turbine blades
      angle += dt * (0.6 + wind * 2.4) * (reduce ? 0 : 1);
      for (let k = 0; k < 3; k++) drawBlade(turb.x + 3, turb.y - 2, angle + k * (Math.PI * 2 / 3), turb.len);
      ctx.globalAlpha = 1; ctx.fillStyle = W_ENERGY; ctx.beginPath(); ctx.arc(turb.x + 3, turb.y - 2, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = W_INK; ctx.lineWidth = 1.1; ctx.stroke();
      // birds
      ctx.lineWidth = 1.1; ctx.globalAlpha = 0.9;
      for (const bd of birds) {
        if (!reduce) { bd.x += bd.s * dt * (1 + wind); if (bd.x > 1.1) { bd.x = -0.1; bd.y = 0.06 + Math.random() * 0.24; } }
        const x = bd.x * W, y = bd.y * H + Math.sin(t * 0.8 + bd.ph) * 6, f = Math.sin(t * 7 + bd.ph) * bd.sz * 0.5;
        ctx.beginPath(); ctx.moveTo(x - bd.sz, y - f); ctx.quadraticCurveTo(x - bd.sz * 0.4, y - 1, x, y); ctx.quadraticCurveTo(x + bd.sz * 0.4, y - 1, x + bd.sz, y - f); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const onMove = (e: PointerEvent) => { const now = performance.now(); const d = Math.hypot(e.clientX - lastX, e.clientY - lastY) / Math.max(1, now - lastT); lastX = e.clientX; lastY = e.clientY; lastT = now; wind = Math.min(2.5, wind + d * 0.08); };
    build();
    const ro = new ResizeObserver(() => build()); ro.observe(host);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(host);
    host.addEventListener('pointermove', onMove);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener('pointermove', onMove); };
  }, [seed]);

  return (
    <div ref={wrap} className={`absolute inset-0 overflow-hidden ${className}`} style={{ background: PAPER }}>
      <canvas ref={ref} className="absolute inset-0 block" aria-hidden="true" />
    </div>
  );
}

export function WindrowHero({ search, below }: { search: ReactNode; below?: ReactNode }) {
  const [typed, setTyped] = useState('');
  // The paragraph spans the same width as the headline's first line.
  const line1 = useRef<HTMLSpanElement>(null);
  const [lineW, setLineW] = useState<number | null>(null);
  useEffect(() => {
    const el = line1.current; if (!el) return;
    const m = () => setLineW(el.getBoundingClientRect().width);
    m(); const ro = new ResizeObserver(m); ro.observe(el);
    document.fonts?.ready.then(m);
    return () => ro.disconnect();
  }, []);

  // typewriter for the second line
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setTyped(PHRASES[0]); return; }
    let p = 0, i = 0, dir = 1, timer = 0 as unknown as number;
    const tick = () => {
      const s = PHRASES[p];
      if (dir > 0) { i++; setTyped(s.slice(0, i)); if (i >= s.length) { dir = -1; timer = window.setTimeout(tick, 2600); return; } timer = window.setTimeout(tick, 55 + Math.random() * 60); }
      else { i--; setTyped(s.slice(0, i)); if (i <= 0) { dir = 1; p = (p + 1) % PHRASES.length; timer = window.setTimeout(tick, 300); return; } timer = window.setTimeout(tick, 28); }
    };
    // start already showing "Let "
    i = 0; setTyped(''); timer = window.setTimeout(tick, 700);
    return () => clearTimeout(timer);
  }, []);


  return (
    <div className="relative w-full h-full overflow-hidden" style={{ background: PARK_PAPER, color: W_INK }}>
      <ParkScene />
      <div className="relative z-10 h-full max-w-[1400px] mx-auto px-5 sm:px-10 pt-20 md:pt-24 pb-[30vh] md:pb-[18vh] flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8 lg:gap-12">
        <div className="min-w-0 lg:flex-1">
          <span className="inline-flex items-center gap-2.5 rounded-full p-1 pr-4 font-geist-mono text-[11px] sm:text-[12px] uppercase tracking-[0.12em] text-white" style={{ background: W_INK }}>
            <span className="rounded-full px-2.5 py-1" style={{ background: '#C9D1BC', color: W_INK }}>Civic</span>Building performance compliance
          </span>
          <h1 className="mt-5 font-geist font-medium tracking-[-0.04em] leading-[1.02] text-[34px] sm:text-[44px] md:text-[52px] lg:text-[58px]">
            <span className="block"><span ref={line1} className="inline-block" style={{ color: W_INK }}>Every building under its limit.</span></span>
            <span className="block min-h-[2em] sm:min-h-[1em]" style={{ color: W_ENERGY }} aria-label={PHRASES[0]}>
              {typed}<span className="inline-block w-[3px] h-[0.8em] ml-1 align-[-0.05em] animate-pulse" style={{ background: W_ENERGY }} />
            </span>
          </h1>
          <div className="mt-6 w-full max-w-[520px] rounded-full bg-white p-1 shadow-[0_14px_32px_-16px_rgba(8,46,41,.35)] ring-1 ring-black/[0.05]">
            {search}
          </div>
          {below && <div className="mt-3 w-full max-w-[520px]">{below}</div>}
        </div>
        <div className="lg:max-w-[380px] lg:pt-14 shrink-0">
          <p className="text-[14px] md:text-[15px] leading-[1.65]" style={{ color: W_INK, opacity: 0.8 }}>
            For property managers in cities that fine buildings for energy and carbon. Civic tracks every building's limit in New York, Washington State, Boston, Denver, DC, St. Louis and Chicago, prices the fine, and builds the plan that closes the gap.
          </p>
        </div>
      </div>
    </div>
  );
}

export default WindrowHero;

/*
  A second, minimal engraving for the dashboard section: a calm view out of a high-floor
  Chicago window. Few lines, lots of paper: sun, a light cloud, offshore turbines turning,
  a clean skyline with a few orange windows, thin window frames and a quiet floor.
*/
export function EngravedRoom({ seed = 31, className = '' }: { seed?: number; className?: string }) {
  /* Looking out of a Civic window at Millennium Park and Cloud Gate (window-bean.jpg, 1280 x 768).
     The view sits behind the window frame, sill and floor; light moves slowly across the scene,
     a sheen slides over the Bean, and warm light falls on the floor. */
  const ref = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const canvas = ref.current!, host = wrap.current!;
    const ctx = canvas.getContext('2d')!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, dpr = 1, base: HTMLCanvasElement | null = null, floorY = 0;
    const img = new Image(); let ready = false;
    img.onload = () => { ready = true; };
    img.src = './window-bean.jpg';
    const IW = 1280, IH = 768, BEAN = { x: 462, y: 545, rx: 192, ry: 104 };

    const build = () => {
      W = Math.max(320, host.offsetWidth); H = Math.max(480, host.offsetHeight); dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      const mobile = W < 760;
      floorY = H * 0.84;
      base = document.createElement('canvas'); base.width = W * dpr; base.height = H * dpr;
      const b = base.getContext('2d')!; b.scale(dpr, dpr); b.lineCap = 'round'; b.strokeStyle = W_INK;
      // the room: a strip of wall above the glass, the frame, the sill and the floor (the view is left open)
      b.fillStyle = PAPER; b.fillRect(0, 0, W, H * 0.03);
      b.globalAlpha = 1; b.lineWidth = 1; b.strokeStyle = W_INK;
      const mull = (fx: number) => { b.fillStyle = PAPER; b.fillRect(fx, 0, 8, floorY); b.beginPath(); b.moveTo(fx, 0); b.lineTo(fx, floorY); b.moveTo(fx + 8, 0); b.lineTo(fx + 8, floorY); b.stroke(); };
      mull(W * (mobile ? 0.04 : 0.08)); mull(W * (mobile ? 0.94 : 0.9));
      b.beginPath(); b.moveTo(0, H * 0.03); b.lineTo(W, H * 0.03); b.stroke();
      b.fillStyle = PAPER; b.fillRect(0, floorY - 4, W, H - floorY + 4); b.beginPath(); b.moveTo(0, floorY - 4); b.lineTo(W, floorY - 4); b.moveTo(0, floorY + 2); b.lineTo(W, floorY + 2); b.stroke();
      const vpx = W * 0.5; b.lineWidth = 0.5; b.globalAlpha = 0.25;
      for (let k = -10; k <= 10; k++) { b.beginPath(); b.moveTo(vpx + k * W * 0.025, floorY + 2); b.lineTo(vpx + k * W * 0.12, H); b.stroke(); }
      b.globalAlpha = 1; b.fillStyle = 'rgba(255,170,90,0.12)';
      for (const [x0, x1] of [[0.16, 0.4], [0.55, 0.82]] as [number, number][]) { b.beginPath(); b.moveTo(W * x0, floorY + 2); b.lineTo(W * x1, floorY + 2); b.lineTo(W * (x1 + 0.1), H); b.lineTo(W * (x0 + 0.08), H); b.closePath(); b.fill(); }
    };

    let raf = 0, visible = true;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || !base) return;
      const t = reduce ? 0 : now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
      if (ready) {
        // the view, covering the glass (0 to the sill), with a slow drift
        const vh = floorY - 4;
        const k = Math.max(W / IW, vh / IH) * (1.04 + 0.02 * Math.sin(t * 0.08));
        const dw = IW * k, dh = IH * k;
        const ox = (W - dw) / 2 + Math.sin(t * 0.05) * W * 0.008, oy = vh - dh * 0.97;
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, vh); ctx.clip();
        ctx.drawImage(img, ox, oy, dw, dh);
        // a sheen sliding over the Bean
        const bx = ox + BEAN.x * k, by = oy + BEAN.y * k, rx = BEAN.rx * k, ry = BEAN.ry * k;
        ctx.save(); ctx.beginPath(); ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
        const p = ((t * 0.12) % 1.6) - 0.3;
        const sx = bx - rx + p * rx * 2;
        const g = ctx.createLinearGradient(sx - rx * 0.25, by - ry, sx + rx * 0.25, by + ry);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.32)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(bx - rx, by - ry, rx * 2, ry * 2);
        ctx.restore();
        // warm late light breathing across the plaza
        const lg = ctx.createRadialGradient(W * 0.8, vh * 0.25, 0, W * 0.8, vh * 0.25, W * 0.7);
        lg.addColorStop(0, `rgba(255,214,170,${0.16 + 0.06 * Math.sin(t * 0.5)})`); lg.addColorStop(1, 'rgba(255,214,170,0)');
        ctx.fillStyle = lg; ctx.fillRect(0, 0, W, vh);
        // a faint reflection on the glass
        const gx = ((t * 0.04) % 1.4) * W - W * 0.2;
        const rg = ctx.createLinearGradient(gx, 0, gx + W * 0.18, vh);
        rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(0.5, 'rgba(255,255,255,0.07)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, vh);
        ctx.restore();
      }
      ctx.drawImage(base, 0, 0, W, H);
    };
    build();
    const ro = new ResizeObserver(() => build()); ro.observe(host);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(host);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [seed]);
  return (
    <div ref={wrap} className={`absolute inset-0 overflow-hidden ${className}`} style={{ background: PAPER }}>
      <canvas ref={ref} className="absolute inset-0 block" aria-hidden="true" />
    </div>
  );
}
