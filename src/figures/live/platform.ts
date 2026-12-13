import { translateAlong, lineOnTop } from '../../iso/iso-kit';
import { loop, follow, spring, tour } from '../runtime';

const SAY = [
  'Diagnose · $4.3M waste',
  'Plan · 5 fixes ranked',
  'Fix · licensed contractor',
  'Verify · bill vs baseline',
];

export function mount(stage: HTMLElement, say: (t: string) => void, d: any) {
  const svg = stage.querySelector('svg')!;
  const pallet = svg.querySelector('[data-part="pallet"]')!;
  const groups = [...svg.querySelectorAll('[data-station]')];
  const tools = [...svg.querySelectorAll('[data-tool]')];
  const lamps = [...svg.querySelectorAll('[data-lamp] .iso-solid')];
  const needle = svg.querySelector('[data-part="needle"]')!;
  const leds = [...svg.querySelectorAll('[data-led] .iso-solid')];
  const { P, STATIONS, toolUp, toolDown, dial } = d;
  let x = STATIONS[0], target = 0, arrivedAt = -1;
  const springs = STATIONS.map((_: number, i: number) => ({ at: toolUp[i], rate: 0 }));
  const T = tour(stage, 4, 3.2, (i) => { target = i; arrivedAt = -1; say(`${i + 1}/4 · ${SAY[i]}`); });
  say(`1/4 · ${SAY[0]}`);
  let order = '';
  const stop = loop(stage, (dt, t, calm) => {
    T.tick(dt, calm);
    x = follow(x, STATIONS[target], dt, 0.5, calm);
    const here = Math.abs(x - STATIONS[target]) < 0.6;
    if (here && arrivedAt < 0) arrivedAt = t;
    pallet.setAttribute('transform', translateAlong(P, [x, 0, 0]));
    // stations the pallet has fully passed go behind it, the rest stay in front
    const key = STATIONS.map((sx: number) => (x > sx + 34 ? 'b' : 'f')).join('');
    if (key !== order) {
      order = key;
      groups.forEach((g, i) => { if (key[i] === 'b') svg.insertBefore(g, pallet); else svg.appendChild(g); });
    }
    STATIONS.forEach((_: number, i: number) => {
      const down = here && i === target && t - arrivedAt > 0.25;
      spring(springs[i], down ? toolDown[i] : toolUp[i], dt, 220, 22, calm);
      tools[i].setAttribute('transform', translateAlong(P, [0, 0, springs[i].at]));
      const lit = here && i === target;
      for (const el of [lamps[i], leds[i]]) if (lit !== el.hasAttribute('data-lit')) lit ? el.setAttribute('data-lit', '') : el.removeAttribute('data-lit');
    });
    // the dial reads how far its plunger has travelled
    const travel = (toolUp[0] - springs[0].at) / (toolUp[0] - toolDown[0]);
    const a = Math.max(0, travel) * Math.PI * 1.45;
    needle.setAttribute('d', lineOnTop([dial.x - Math.sin(a) * 2.6, Math.cos(a) * 2.6], [dial.x + Math.sin(a) * (dial.R - 3.2), -Math.cos(a) * (dial.R - 3.2)], dial.z + 0.2, P));
  });
  return () => { stop(); T.stop(); };
}
