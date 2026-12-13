import { translateAlong, ring, lineSvg, onTop, solidSvg } from '../../iso/iso-kit';
// @ts-ignore shared kit module
import * as G from '../../../figures/kit/lathe.mjs';
import { loop, follow, spring } from '../runtime';

const SAY = ['Agreement on the platen', 'Sealed · 20 to 30% of verified savings', 'For 36 months · no savings, no fee'];

export function mount(stage: HTMLElement, say: (t: string) => void, d: any) {
  const svg = stage.querySelector('svg')!;
  const { P, DIE, DIE_UP, DIE_DOWN, PIVOT, TONGUE_Z } = d;
  const dieEl = svg.querySelector('[data-part="die"]')!;
  const lever = svg.querySelector('[data-part="lever"]')!;
  const seal = svg.querySelector('[data-part="seal"]')!;
  let paused = false, clock = 0, shown = -1, sealed = 0;
  const die = { at: DIE_UP, rate: 0 };
  let ang = -0.55;
  const drawLever = (a: number) => {
    const dir = [-Math.cos(a), 0, -Math.sin(a)];
    const F = G.frameAlong([PIVOT[0], 9, PIVOT[2]], dir);
    const end = [PIVOT[0] + dir[0] * 52, 9, PIVOT[2] + dir[2] * 52];
    lever.innerHTML = solidSvg(G.solidOf([[0, 4], [3, 4], [5, 2.4, 1], [52, 2], [52.01, 0.01]], F, P), { tone: 'mid' })
      + solidSvg(G.sphereOf(end, 5.4, P), { tone: 'hi', crease: 'lo' });
  };
  const drawSeal = (p: number) => {
    if (p <= 0.01) { seal.innerHTML = ''; return; }
    const r = (DIE.r - 3) * (0.6 + 0.4 * p);
    const c = [DIE.x, DIE.y];
    const chk = onTop([[c[0] - 4, c[1] + 0.5], [c[0] - 1, c[1] + 3.6], [c[0] + 4.6, c[1] - 3]], TONGUE_Z, P);
    seal.innerHTML = `<g opacity="${Math.min(1, p).toFixed(2)}">${lineSvg(ring(c[0], c[1], r, TONGUE_Z, P, 48) + ring(c[0], c[1], r - 2, TONGUE_Z, P, 48), { tone: 'lit' })}${lineSvg(chk, { tone: 'lit', free: true })}</g>`;
  };
  const stop = loop(stage, (dt, _t, calm) => {
    if (!paused && !calm) clock += dt;
    const T = 6.4;
    if (clock > T) { clock = 0; sealed = 0; }
    // 0-1.2 s rest, 1.2-2.2 s pull, 2.2 s release, the seal stays until the cycle ends
    const pull = clock > 1.2 && clock < 2.2;
    ang = follow(ang, pull ? 0.12 : -0.55, dt, 0.18, calm);
    const t01 = (ang + 0.55) / 0.67;
    spring(die, DIE_UP + (DIE_DOWN - DIE_UP) * Math.max(0, Math.min(1, t01)), dt, 600, 40, calm);
    dieEl.setAttribute('transform', translateAlong(P, [0, 0, die.at]));
    if (die.at < DIE_DOWN + 0.4) sealed = 1;
    drawLever(ang);
    const vis = sealed ? Math.min(1, (die.at - DIE_DOWN) / 4 + 0.15) : 0;
    drawSeal(clock > 1.2 ? vis : 0);
    const s = clock < 1.2 ? 0 : clock < 3.6 ? 1 : 2;
    if (s !== shown) { shown = s; say(SAY[s]); }
  });
  return () => stop();
}
