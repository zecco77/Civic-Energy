import { translateAlong, iso } from '../../iso/iso-kit';
import { loop, spring, tour } from '../runtime';

function hull(pts: number[][]) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: number[][] = [], up: number[][] = [];
  for (const q of p) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of [...p].reverse()) { while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

export function mount(stage: HTMLElement, say: (t: string) => void, d: any) {
  const svg = stage.querySelector('svg')!;
  const { P, TRADES, OPEN, YF, zs, DRAWER_H, X0, W } = d;
  const drawers = [...svg.querySelectorAll('[data-drawer]')];
  const clips = [...svg.querySelectorAll('[data-clip]')];
  // the tour opens the drawers top to bottom: index i is drawer 3 - i
  let open = 3;
  const pos = drawers.map((_, i) => ({ at: i === open ? OPEN : 0, rate: 0 }));
  const text = (i: number) => `${TRADES[i].say} · ${TRADES[i].n} listed`;
  const T = tour(stage, 4, 3, (i) => { open = 3 - i; say(text(open)); });
  say(text(open));
  const stop = loop(stage, (dt, _t, calm) => {
    T.tick(dt, calm);
    drawers.forEach((g, i) => {
      spring(pos[i], i === open ? OPEN : 0, dt, 120, 19, calm);
      const o = Math.max(0, pos[i].at);
      g.setAttribute('transform', translateAlong(P, [0, o, 0]));
      const z0 = zs[i] - 1.2, z1 = zs[i] + DRAWER_H[i] + 0.2;
      const y0 = YF - 2.2, y1 = YF + o + 6;
      const corners: number[][] = [];
      for (const x of [X0 - 0.5, X0 + W + 0.5]) for (const y of [y0, y1]) for (const z of [z0, z1]) corners.push(iso([x, y, z], P));
      const h = hull(corners);
      clips[i].setAttribute('d', 'M' + h.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L') + 'Z');
    });
  });
  return () => { stop(); T.stop(); };
}
