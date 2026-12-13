import { useEffect, useRef } from 'react';

// An engraved-print Chicago lakefront drawn live on a canvas, in Civic ink on cream paper.
// Cursor speed is the wind, water lines part around the cursor, clicks send a flock of
// "fix" tags to a building that is leaking energy, and scrolling pushes the view toward
// the skyline. Original artwork; colours follow the Civic brand.

const INK = '#082E29';
const PAPER = '#F5F0E4';
const ACCENT = '#FF7500';

const TAGS = ['LED retrofit', 'ComEd rebate', 'HVAC tune-up', 'Air sealing', 'Peoples Gas rebate', 'Smart controls', 'Verified savings'];

type Building = {
  x: number; w: number; top: number; kind: 'box' | 'stepped' | 'tapered' | 'spire';
  windows: { x: number; y: number }[];
  glow: number[];
  wasteful: boolean; fixed: boolean; fixedAt: number;
};
type Tag = { x: number; y: number; vx: number; vy: number; b: Building; label: string; phase: number; done: boolean };

function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x: number, y: number) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x: number, y: number) => noise(x, y) * 0.65 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.35;

export function EngravedHero({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = 0, H = 0, dpr = 1, horizon = 0, textRight = 0;
    let buildings: Building[] = [];
    let heightAt = new Float32Array(0);
    let maxH = 1;
    let skyline: HTMLCanvasElement | null = null;
    const tags: Tag[] = [];
    let t = 0, last = performance.now(), start = last;
    let wind = 0.3, cloudOff = 0;
    const mouse = { x: -999, y: -999, px: -999, py: -999, active: false };
    let boatX = 0;
    let zoom = 1;
    let lastFlock = 0;
    let raf = 0;
    let visible = true;

    function build() {
      const rect = canvas.getBoundingClientRect();
      W = Math.max(320, rect.width); H = Math.max(360, rect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      horizon = Math.round(H * (W < 700 ? 0.84 : 0.8));
      textRight = W >= 768 ? Math.max(24, (W - 1280) / 2 + 24) + 620 : 0;
      boatX = W * 0.2;

      const rnd = mulberry(7);
      const s = Math.min(1.25, Math.max(0.6, W / 1280));
      buildings = [];
      let x = textRight ? textRight - 30 : -10;
      while (x < W + 10) {
        const w = (16 + rnd() * 34) * s;
        const c = Math.exp(-(((x / W) - 0.66) ** 2) / 0.04);
        const fx = x / W;
        const leftCalm = W > 900 ? 0.3 + 0.7 * Math.min(1, Math.max(0, (fx - 0.42) / 0.14)) : 1;
        const h = (H * 0.035 + rnd() * H * 0.06 + c * H * 0.16 * (0.4 + rnd() * 0.6)) * leftCalm;
        buildings.push(mk(x, w, horizon - h, 'box', rnd));
        x += w + (rnd() < 0.3 ? 2 * s : 0);
      }
      const special: [number, number, number, Building['kind']][] = [
        [0.7, 44, 0.42, 'stepped'], [0.57, 38, 0.35, 'tapered'], [0.8, 28, 0.31, 'spire'], [0.63, 32, 0.26, 'box'],
      ];
      for (const [fx, fw, fh, kind] of special) {
        const bw = fw * s;
        const bx = W * fx - bw / 2;
        buildings = buildings.filter((b) => b.x + b.w < bx - 1 || b.x > bx + bw + 1 || b.top < horizon - H * fh * 0.6);
        buildings.push(mk(bx, bw, horizon - H * fh, kind, rnd));
      }
      buildings.sort((a, b) => a.top - b.top).reverse();
      const tall = [...buildings].sort((a, b) => a.top - b.top).slice(0, 14);
      tall.forEach((b, i) => { if (i % 2 === 0) b.wasteful = true; });

      heightAt = new Float32Array(Math.ceil(W) + 1);
      maxH = 1;
      for (const b of buildings) {
        for (let px = Math.max(0, Math.floor(b.x)); px < Math.min(W, b.x + b.w); px++) {
          heightAt[px] = Math.max(heightAt[px], horizon - b.top);
        }
      }
      for (let i = 0; i < heightAt.length; i++) maxH = Math.max(maxH, heightAt[i]);
      drawSkyline();
    }

    function mk(x: number, w: number, top: number, kind: Building['kind'], rnd: () => number): Building {
      const windows: { x: number; y: number }[] = [];
      const glow: number[] = [];
      for (let y = top + 8; y < horizon - 6; y += 7) {
        for (let wx = x + 4; wx < x + w - 4; wx += 5) {
          windows.push({ x: wx, y });
          if (rnd() < 0.28) glow.push(windows.length - 1);
        }
      }
      return { x, w, top, kind, windows, glow, wasteful: false, fixed: false, fixedAt: 0 };
    }

    function outline(c: CanvasRenderingContext2D, b: Building) {
      const { x, w, top } = b;
      c.beginPath();
      if (b.kind === 'stepped') {
        const h = horizon - top;
        c.moveTo(x, horizon); c.lineTo(x, top + h * 0.35); c.lineTo(x + w * 0.18, top + h * 0.35);
        c.lineTo(x + w * 0.18, top + h * 0.12); c.lineTo(x + w * 0.36, top + h * 0.12); c.lineTo(x + w * 0.36, top);
        c.lineTo(x + w * 0.7, top); c.lineTo(x + w * 0.7, top + h * 0.2); c.lineTo(x + w, top + h * 0.2); c.lineTo(x + w, horizon);
      } else if (b.kind === 'tapered') {
        c.moveTo(x, horizon); c.lineTo(x + w * 0.16, top); c.lineTo(x + w * 0.84, top); c.lineTo(x + w, horizon);
      } else if (b.kind === 'spire') {
        c.moveTo(x, horizon); c.lineTo(x, top + 18); c.lineTo(x + w * 0.5, top); c.lineTo(x + w, top + 18); c.lineTo(x + w, horizon);
      } else {
        c.rect(x, top, w, horizon - top);
      }
      c.closePath();
    }

    function drawSkyline() {
      skyline = document.createElement('canvas');
      skyline.width = canvas.width; skyline.height = canvas.height;
      const c = skyline.getContext('2d')!;
      c.scale(dpr, dpr);
      for (const b of [...buildings].sort((a, b2) => a.top - b2.top)) {
        c.save();
        outline(c, b);
        c.fillStyle = PAPER; c.fill();
        c.clip();
        c.strokeStyle = INK;
        for (let hx = b.x; hx < b.x + b.w; hx += 2.4) {
          const f = (hx - b.x) / b.w;
          c.lineWidth = 0.35 + f * 1.05;
          c.beginPath(); c.moveTo(hx, b.top - 2); c.lineTo(hx, horizon); c.stroke();
        }
        c.fillStyle = PAPER;
        for (const wn of b.windows) c.fillRect(wn.x, wn.y, 2, 3);
        c.restore();
        outline(c, b);
        c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
        if (b.kind === 'stepped' || b.kind === 'tapered') {
          const cx1 = b.x + b.w * (b.kind === 'stepped' ? 0.45 : 0.3), cx2 = b.x + b.w * (b.kind === 'stepped' ? 0.62 : 0.7);
          c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(cx1, b.top); c.lineTo(cx1, b.top - 26); c.moveTo(cx2, b.top); c.lineTo(cx2, b.top - 22); c.stroke();
        }
      }
      c.lineWidth = 1.2; c.strokeStyle = INK;
      c.beginPath(); c.moveTo(textRight ? textRight - 30 : 0, horizon + 0.5); c.lineTo(W, horizon + 0.5); c.stroke();
    }

    function drawSky() {
      const rows = 4;
      const buckets: Path2D[] = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      const nearText = textRight > 0;
      for (let y = 4; y < horizon - 2; y += rows) {
        const ty = y / horizon;
        const sway = Math.sin(y * 0.05 + t * 0.6) * wind * 0.8;
        let seg = -1, segStart = 0;
        for (let x = 0; x <= W; x += 5) {
          const f = fbm(x * 0.0042 + cloudOff, y * 0.012);
          const cloud = Math.min(1, Math.max(0, (f - 0.5) / 0.16));
          let tone = (0.12 + 0.48 * (1 - ty)) * (1 - cloud * 0.9) + Math.exp(-(((f - 0.5) / 0.022) ** 2)) * 0.55;
          if (nearText) {
            const dx = Math.max(0, x - textRight) / 140;
            tone *= Math.min(1, 0.18 + dx);
          }
          const lvl = tone < 0.12 ? -1 : tone < 0.3 ? 0 : tone < 0.5 ? 1 : tone < 0.7 ? 2 : 3;
          if (lvl !== seg) {
            if (seg >= 0) { buckets[seg].moveTo(segStart, y + sway); buckets[seg].lineTo(x, y + sway); }
            seg = lvl; segStart = x;
          }
        }
        if (seg >= 0) { buckets[seg].moveTo(segStart, y + sway); buckets[seg].lineTo(W, y + sway); }
      }
      ctx.strokeStyle = INK;
      [0.35, 0.65, 1.0, 1.45].forEach((lw, i) => { ctx.lineWidth = lw; ctx.stroke(buckets[i]); });
    }

    function drawWater() {
      const buckets: Path2D[] = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      let r = 0;
      for (let y = horizon + 4; y < H + 4; y += 3 + r * 0.06, r++) {
        const d = (y - horizon) / (H - horizon);
        let seg = -1;
        let started = false;
        for (let x = 0; x <= W; x += 4) {
          const refl = Math.max(0, (heightAt[Math.min(heightAt.length - 1, x)] / maxH) * (1 - d * 1.25));
          const flick = noise(x * 0.05 + t * 0.8, r * 0.7);
          let tone = 0.14 + 0.32 * d + 0.7 * refl * (0.6 + flick * 0.5);
          if (flick > 0.82) tone *= 0.25;
          if (textRight && x < textRight + 60 && y < horizon + 150) tone *= Math.min(1, 0.15 + Math.max(0, x - textRight) / 120 + Math.max(0, y - horizon - 90) / 80);
          let yy = y + Math.sin(x * 0.02 + t * (1 + wind * 1.5) + r * 0.7) * (0.6 + d * 1.6);
          if (mouse.active) {
            const dx = x - mouse.x, dy = y - mouse.y, dist = Math.hypot(dx, dy);
            if (dist < 70) yy += (dy / (dist || 1)) * (70 - dist) * 0.3;
          }
          const lvl = tone < 0.16 ? -1 : tone < 0.3 ? 0 : tone < 0.48 ? 1 : tone < 0.68 ? 2 : 3;
          if (lvl !== seg || !started) {
            if (lvl >= 0) buckets[lvl].moveTo(x, yy);
            seg = lvl; started = true;
          } else if (lvl >= 0) {
            buckets[lvl].lineTo(x, yy);
          }
        }
      }
      ctx.strokeStyle = INK;
      [0.4, 0.7, 1.05, 1.5].forEach((lw, i) => { ctx.lineWidth = lw; ctx.stroke(buckets[i]); });
    }

    function drawBoat() {
      const by = horizon + (H - horizon) * 0.42;
      const x = boatX;
      ctx.save();
      ctx.strokeStyle = INK; ctx.fillStyle = PAPER; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x - 16, by); ctx.lineTo(x + 16, by); ctx.lineTo(x + 11, by + 6); ctx.lineTo(x - 11, by + 6); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, by - 1); ctx.lineTo(x, by - 34); ctx.lineTo(x + 15 + wind * 4, by - 4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      for (let i = 1; i < 6; i++) {
        const yy = by - 34 + i * 5.5;
        const xe = x + (15 + wind * 4) * (i * 5.5 / 30);
        ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x + 1, yy); ctx.lineTo(xe, yy); ctx.stroke();
      }
      ctx.restore();
    }

    function drawLife() {
      for (const b of buildings) {
        if (!b.wasteful) continue;
        const fixedFor = b.fixed ? t - b.fixedAt : -1;
        if (!b.fixed) {
          for (let i = 0; i < b.glow.length; i++) {
            const wn = b.windows[b.glow[i]];
            const a = 0.45 + 0.4 * Math.sin(t * 2.2 + i * 1.7);
            ctx.globalAlpha = a; ctx.fillStyle = ACCENT; ctx.fillRect(wn.x, wn.y, 2, 3);
          }
          ctx.globalAlpha = 1;
          ctx.strokeStyle = ACCENT; ctx.lineWidth = 1;
          const cx = b.x + b.w / 2;
          for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            for (let j = 0; j < 9; j++) {
              const yy = b.top - 6 - j * 6 - ((t * 18) % 6);
              const xx = cx + (k - 1) * 6 + Math.sin(j * 0.8 + t * 3 + k) * 2.5 + wind * j * 1.4;
              ctx.globalAlpha = Math.max(0, 0.8 - j * 0.09);
              j === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
            }
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        } else if (fixedFor < 3) {
          const a = Math.min(1, fixedFor * 2) * Math.max(0, 1 - (fixedFor - 2));
          const cx = b.x + b.w / 2, yy = b.top - 18 - fixedFor * 8;
          ctx.globalAlpha = a;
          ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 1;
          ctx.font = '600 11px Inter, system-ui, sans-serif';
          const label = 'Fixed and verified';
          const tw = ctx.measureText(label).width + 14;
          ctx.beginPath(); ctx.roundRect(cx - tw / 2, yy - 10, tw, 18, 9); ctx.fill(); ctx.stroke();
          ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.fillText(label, cx, yy + 3);
          ctx.globalAlpha = 1;
        }
      }
    }

    function sendFlock(fromX: number, fromY: number) {
      const open = buildings.filter((b) => b.wasteful && !b.fixed && !tags.some((g) => g.b === b));
      if (!open.length) return;
      open.sort((a, b) => Math.abs(a.x - fromX) - Math.abs(b.x - fromX));
      const target = open[0];
      const n = 4;
      for (let i = 0; i < n; i++) {
        tags.push({
          x: fromX + (Math.random() - 0.5) * 30, y: fromY + (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 2,
          b: target, label: TAGS[Math.floor(Math.random() * TAGS.length)], phase: Math.random() * 6, done: false,
        });
      }
      lastFlock = t;
    }

    function drawTags(dt: number) {
      ctx.font = '500 10.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      for (const g of tags) {
        const tx = g.b.x + g.b.w / 2, ty = g.b.top + 10;
        const dx = tx - g.x, dy = ty - g.y, dist = Math.hypot(dx, dy) || 1;
        const sp = 3.4;
        g.vx += ((dx / dist) * sp - g.vx) * 0.05 * dt * 60;
        g.vy += ((dy / dist) * sp - g.vy) * 0.05 * dt * 60;
        g.x += (g.vx + Math.sin(t * 6 + g.phase) * 0.6 + wind * 0.5) * dt * 60;
        g.y += (g.vy + Math.cos(t * 5 + g.phase) * 0.6) * dt * 60;
        if (dist < 14) g.done = true;
        const tw = ctx.measureText(g.label).width + 18;
        ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(g.x - tw / 2, g.y - 9, tw, 18, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.arc(g.x - tw / 2 + 8, g.y, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = INK; ctx.fillText(g.label, g.x - tw / 2 + 13, g.y + 3.5);
      }
      for (let i = tags.length - 1; i >= 0; i--) {
        if (tags[i].done) {
          const b = tags[i].b;
          tags.splice(i, 1);
          if (!tags.some((g) => g.b === b)) { b.fixed = true; b.fixedAt = t; }
        }
      }
      const waste = buildings.filter((b) => b.wasteful);
      if (waste.length && waste.every((b) => b.fixed && t - b.fixedAt > 5)) waste.forEach((b) => (b.fixed = false));
    }

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduce) t += dt;
      const speed = mouse.px > -999 ? Math.hypot(mouse.x - mouse.px, mouse.y - mouse.py) / Math.max(dt, 0.001) : 0;
      mouse.px = mouse.x; mouse.py = mouse.y;
      wind += (Math.min(3, 0.3 + speed / 400) - wind) * 0.04;
      cloudOff += dt * (0.02 + wind * 0.05);
      boatX += dt * (8 + wind * 14);
      if (boatX > W + 40) boatX = -40;
      if (!reduce && t - lastFlock > 7) sendFlock(W * (0.05 + Math.random() * 0.25), horizon * (0.3 + Math.random() * 0.3));

      const sy = Math.min(1, window.scrollY / 700);
      zoom += (1 + sy * 0.14 - zoom) * 0.15;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
      ctx.translate(W * 0.6, horizon); ctx.scale(zoom, zoom); ctx.translate(-W * 0.6, -horizon);
      drawSky();
      if (skyline) ctx.drawImage(skyline, 0, 0, W, H);
      drawLife();
      drawWater();
      drawBoat();
      drawTags(dt);

      const p = reduce ? 1 : Math.min(1, (now - start) / 1400);
      if (p < 1) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const e = 1 - (1 - p) ** 3;
        ctx.fillStyle = PAPER; ctx.fillRect(e * W, 0, W, H);
        ctx.strokeStyle = ACCENT; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(e * W, 0); ctx.lineTo(e * W, H); ctx.stroke();
      }
      if (!reduce && visible) raf = requestAnimationFrame(frame);
    }

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left - W * 0.6) / zoom + W * 0.6;
      mouse.y = (e.clientY - r.top - horizon) / zoom + horizon;
      mouse.active = true;
    };
    const onLeave = () => { mouse.active = false; };
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('a,button,input,form,select,textarea,[data-no-flock]')) return;
      const r = canvas.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom) return;
      sendFlock((e.clientX - r.left - W * 0.6) / zoom + W * 0.6, (e.clientY - r.top - horizon) / zoom + horizon);
    };

    build();
    const host = canvas.parentElement!;
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('click', onClick);
    const ro = new ResizeObserver(() => { build(); if (reduce) frame(performance.now()); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !reduce) { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); }
    });
    io.observe(canvas);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('click', onClick);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
