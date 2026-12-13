import { translateAlong, depthOf, cylinder, solidSvg } from '../../iso/iso-kit';
import { loop, follow, spring, tour } from '../runtime';

const money = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${n}`);

export function mount(stage: HTMLElement, say: (t: string) => void, d: any) {
  const svg = stage.querySelector('svg')!;
  const { P, ARM, ARM_Z, CHUNKS, towers, items } = d;
  const els = new Map<string, Element>();
  svg.querySelectorAll('[data-item]').forEach((e) => els.set(e.getAttribute('data-item')!, e));
  const trolley = svg.querySelector('[data-part="trolley"]')!;
  const rod = svg.querySelector('[data-part="rod"]')!;
  const lamp = svg.querySelector('[data-lamp] .iso-solid')!;
  const bldg = [...svg.querySelectorAll('[data-building]')].sort((a, b) => +a.getAttribute('data-building')! - +b.getAttribute('data-building')!);
  const first = els.get('b0')!; const anchor = first.parentNode!;
  let x = towers[0].x, y = towers[0].y, target = 0, settled = 0;
  const len = { at: 0, rate: 0 };
  const text = (i: number) => { const t = towers[i]; return `${t.name} · ${t.waste ? money(t.waste) + ' waste' : 'no waste found'}`; };
  const T = tour(stage, towers.length, 3.2, (i) => { target = i; settled = 0; say(text(i)); });
  say(text(0));
  let order = '';
  const litNow = (i: number) => bldg.forEach((g, j) => g.querySelectorAll('.iso-solid').forEach((s) => (j === i ? s.setAttribute('data-lit', '') : s.removeAttribute('data-lit'))));
  let litIdx = -1;
  const stop = loop(stage, (dt, _t, calm) => {
    T.tick(dt, calm);
    const t = towers[target];
    x = follow(x, t.x, dt, 0.5, calm);
    y = follow(y, t.y, dt, 0.45, calm);
    const here = Math.abs(x - t.x) < 0.5 && Math.abs(y - t.y) < 0.5;
    settled = here ? settled + dt : 0;
    const reach = ARM_Z - 6 - (t.top + 1.5);
    spring(len, here && settled > 0.2 ? reach : 4, dt, 200, 22, calm);
    for (let i = 0; i < CHUNKS; i++) els.get('a' + i)!.setAttribute('transform', translateAlong(P, [x, 0, 0]));
    els.get('carriage')!.setAttribute('transform', translateAlong(P, [x, 0, 0]));
    trolley.setAttribute('transform', translateAlong(P, [x, y, 0]));
    const z0 = ARM_Z - 6 - len.at;
    rod.innerHTML = solidSvg(cylinder(x, y, 0.9, z0, len.at, P, 12), { tone: 'hi', crease: 'none', lit: true }) + solidSvg(cylinder(x, y, 2, z0 - 1.6, 1.6, P, 16), { tone: 'hi', lit: true });
    const on = here && len.at > reach - 0.6 ? target : -1;
    if (on !== litIdx) { litIdx = on; litNow(on); on >= 0 ? lamp.setAttribute('data-lit', '') : lamp.removeAttribute('data-lit'); }
    // painter's order: static city items, the arm chunks and the probe, by depth
    const list: [string, number][] = Object.entries(items) as any;
    const seg = (ARM.y1 - ARM.y0) / CHUNKS;
    for (let i = 0; i < CHUNKS; i++) list.push(['a' + i, depthOf([x, ARM.y0 + (i + 0.5) * seg, ARM_Z], P)]);
    list.push(['probe', depthOf([x, y, (z0 + ARM_Z) / 2], P)]);
    list.push(['carriage', depthOf([x, ARM.y0 - 6, ARM_Z + 8], P)]);
    list.sort((a, b) => a[1] - b[1]);
    const key = list.map((l) => l[0]).join();
    if (key !== order) { order = key; list.forEach(([k]) => anchor.appendChild(els.get(k)!)); }
  });
  return () => { stop(); T.stop(); };
}
