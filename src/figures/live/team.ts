// @ts-ignore shared with the build
import { makeHead } from '../../../figures/team/parts.mjs';
import { loop, tour } from '../runtime';

export function mount(stage: HTMLElement, say: (t: string) => void, d: any) {
  const svg = stage.querySelector('svg')!;
  const { P, ANG, FOUNDERS } = d;
  const head = makeHead(P);
  const host = svg.querySelector('[data-part="head"]')!;
  const legs = [...svg.querySelectorAll('[data-leg]')];
  let i = 0, t = ANG[0], lit = -1;
  const text = (n: number) => `${FOUNDERS[n].name} · ${FOUNDERS[n].role}`;
  const T = tour(stage, FOUNDERS.length, 3.2, (n) => { i = n; say(text(n)); });
  say(text(0));
  let last = NaN;
  const stop = loop(stage, (dt, _t, calm) => {
    T.tick(dt, calm);
    let target = ANG[i];
    while (target - t > Math.PI) target -= Math.PI * 2;
    while (target - t < -Math.PI) target += Math.PI * 2;
    t = calm ? target : t + (target - t) * (1 - Math.exp(-dt / 0.5));
    if (Math.abs(t - last) > 0.0005) { last = t; host.innerHTML = head(t); }
    const on = Math.abs(target - t) < 0.05 ? i : -1;
    if (on !== lit) {
      lit = on;
      legs.forEach((g) => g.querySelectorAll('.iso-solid').forEach((s) => (+g.getAttribute('data-leg')! === on ? s.setAttribute('data-lit', '') : s.removeAttribute('data-lit'))));
    }
  });
  return () => { stop(); T.stop(); };
}
