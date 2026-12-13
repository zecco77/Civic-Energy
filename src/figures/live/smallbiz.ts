import { translateAlong, slabOf, solidSvg, lineSvg, segment } from '../../iso/iso-kit';
// @ts-ignore shared kit module
import * as G from '../../../figures/kit/lathe.mjs';
import { loop, follow } from '../runtime';

// The page's own example: 2,500 sq ft, $900 electric and $400 gas a month, built before 1980.
const annual = (900 + 400) * 12;
const lo = annual * 0.15, hi = annual * 0.25;
const usd = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
const STEPS = [
  { say: 'Floor area · 2,500 sq ft', keys: [1, 4] },
  { say: 'Electric · $900 a month', keys: [8, 9] },
  { say: 'Gas · $400 a month', keys: [3, 10] },
  { say: 'Built before 1980', keys: [12] },
  { say: `Waste · ${usd(lo)} to ${usd(hi)} a year`, keys: [14] },
];
const LINE = 6;

export function mount(stage: HTMLElement, say: (t: string) => void, d: any) {
  const svg = stage.querySelector('svg')!;
  const { P, TAPE, BODY_H, CRANK, BODY_W } = d;
  const keys = [...svg.querySelectorAll('[data-key]')].sort((a, b) => +a.getAttribute('data-key')! - +b.getAttribute('data-key')!);
  const tape = svg.querySelector('[data-part="tape"]')!;
  const crank = svg.querySelector('[data-part="crank"]')!;
  let paused = false, clock = 0, printed = 0, feed = 0;
  const lens = [0.7, 0.55, 0.5, 0.62, 0.85];
  const drawTape = () => {
    const len = 8 + feed * LINE;
    const fy = TAPE.y + 0.5;
    let s = solidSvg(slabOf({ x: TAPE.x, y: TAPE.y - 0.5, w: TAPE.w, d: 1, r: 0 }, TAPE.base, len, P, 2), { tone: 'hi', crease: 'lo' });
    // printed lines: the newest sits just above the slot, older ones ride up with the tape
    for (let j = 0; j < printed; j++) {
      const z = TAPE.base + 4 + (feed - j - 1) * LINE + 1.5;
      if (z > TAPE.base + len - 1) continue;
      const last = j === STEPS.length - 1;
      const x0 = TAPE.x + 3, x1 = TAPE.x + 3 + (TAPE.w - 6) * lens[j];
      s += lineSvg(segment([x0, fy, z], [x1, fy, z], P) + (last ? segment([x0, fy, z - 1.6], [TAPE.x + TAPE.w - 3, fy, z - 1.6], P) : ''), { tone: last ? 'lit' : 'mid', free: true });
    }
    // the serrated top edge once torn
    tape.innerHTML = s;
  };
  let ang = 0;
  const drawCrank = (a: number) => {
    const hub = [BODY_W + 2, CRANK.y, CRANK.z];
    const tip = [hub[0] + 2, hub[1] + Math.cos(a) * 15, hub[2] + Math.sin(a) * 15];
    const F = G.frameAlong(hub, [0, Math.cos(a), Math.sin(a)]);
    const H = G.frameAlong([tip[0], tip[1], tip[2]], [1, 0, 0]);
    crank.innerHTML = solidSvg(G.disc(0, 15, 1.6, F, P), { tone: 'mid' }) + solidSvg(G.disc(0, 2.4, 3, G.frameAlong(hub, [1, 0, 0]), P), { tone: 'mid' }) + solidSvg(G.disc(0, 9, 2.4, H, P), { tone: 'hi', crease: 'lo' });
  };
  say(STEPS[0].say);
  const keyAt = keys.map(() => 0);
  let lastSay = '';
  const stop = loop(stage, (dt, _t, calm) => {
    if (!paused && !calm) clock += dt;
    // each step is 1.6 s: keys pressed in the first 0.8 s, the crank pulls in the last 0.8 s
    const total = STEPS.length * 1.6 + 2.4;
    if (clock > total) { clock = 0; printed = 0; feed = 0; }
    const step = Math.min(STEPS.length - 1, Math.floor(clock / 1.6));
    const into = clock - step * 1.6;
    const done = clock >= STEPS.length * 1.6;
    keys.forEach((_, i) => {
      const s = STEPS[step];
      const k = s.keys.indexOf(i);
      const pressed = !done && k >= 0 && into > k * 0.32 && into < k * 0.32 + 0.22;
      keyAt[i] = follow(keyAt[i], pressed ? -1.4 : 0, dt, 0.05, calm);
      keys[i].setAttribute('transform', translateAlong(P, [0, 0, keyAt[i]]));
    });
    const pull = !done && into > 0.8 ? Math.sin(((into - 0.8) / 0.8) * Math.PI) : 0;
    ang = follow(ang, -pull * 1.1, dt, 0.06, calm);
    drawCrank(-Math.PI / 2 + 0.5 + ang);
    const want = done ? STEPS.length : step + (into > 1.2 ? 1 : 0);
    if (want > printed) printed = want;
    feed = follow(feed, printed, dt, 0.18, calm);
    drawTape();
    const text = STEPS[Math.max(0, Math.min(STEPS.length - 1, printed - 1))].say;
    if (text !== lastSay) { lastSay = text; say(text); }
  });
  return () => stop();
}
