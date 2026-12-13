import { translateAlong, lineOnTop } from '../../iso/iso-kit';
import { loop, spring, tour } from '../runtime';

// State n: the first n sources are inserted (0..3). Confidence is set by the best one inserted.
export function mount(stage: HTMLElement, say: (t: string) => void, d: any) {
  const svg = stage.querySelector('svg')!;
  const cards = [...svg.querySelectorAll('[data-card]')];
  const leds = [...svg.querySelectorAll('[data-led] .iso-solid')];
  const needle = svg.querySelector('[data-part="needle"]')!;
  const { P, OUT_Z, IN_Z, GAUGE, TOP, NAMES, LEVEL } = d;
  let n = 1;
  const pos = cards.map((_, i) => ({ at: i < n ? IN_Z : OUT_Z, rate: 0 }));
  const span = Math.PI * 1.2;
  const angleOf = (lvl: number) => (lvl < 0 ? -span / 2 : -span / 3 + (lvl * span) / 3);
  let ang = angleOf(0);
  const text = (m: number) => (m === 0 ? 'No source · no estimate' : `${NAMES[m - 1]} in · ${LEVEL[m - 1]} confidence`);
  const T = tour(stage, 4, 2.8, (i) => { n = i; say(text(n)); });
  say(text(n));
  const stop = loop(stage, (dt, _t, calm) => {
    T.tick(dt, calm);
    cards.forEach((c, i) => {
      spring(pos[i], i < n ? IN_Z : OUT_Z, dt, 160, 20, calm);
      c.setAttribute('transform', translateAlong(P, [0, 0, pos[i].at]));
      const lit = i < n;
      if (lit !== leds[i].hasAttribute('data-lit')) lit ? leds[i].setAttribute('data-lit', '') : leds[i].removeAttribute('data-lit');
    });
    const target = angleOf(n - 1);
    ang = calm ? target : ang + (target - ang) * (1 - Math.exp(-dt / 0.35));
    const { x, y, R } = GAUGE;
    needle.setAttribute('d', lineOnTop([x - Math.sin(ang) * 2.6, y + Math.cos(ang) * 2.6], [x + Math.sin(ang) * (R - 3.2), y - Math.cos(ang) * (R - 3.2)], TOP + 4.8, P));
  });
  return () => { stop(); T.stop(); };
}
