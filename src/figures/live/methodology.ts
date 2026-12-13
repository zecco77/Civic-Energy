import { translateAlong, lineOnTop } from '../../iso/iso-kit';
import { loop, follow, spring } from '../runtime';

// waste share from the ENERGY STAR score, the same rule as services/financials.ts
const wasteOf = (s: number) => Math.min(0.5, Math.max(0, (75 - s) / 100));

export function mount(stage: HTMLElement, say: (t: string) => void, d: any) {
  const svg = stage.querySelector('svg')!;
  const car = svg.querySelector('[data-part="carriage"]')!;
  const plunger = svg.querySelector('[data-part="plunger"]')!;
  const needle = svg.querySelector('[data-part="needle"]')!;
  const { P, PER, CAM_L, CAR_TOP, LOW, RISE, DIAL, SCORES } = d;
  const camX = (s: number) => -CAM_L / 2 + (100 - s) * PER;
  const camH = (s: number) => LOW + (wasteOf(s) / 0.5) * RISE;
  let score = SCORES[0].s, target = score, held = 0, clock = 0, idx = 0;
  const tip = { at: CAR_TOP + camH(score), rate: 0 };
  const onMove = (e: PointerEvent) => {
    const b = stage.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - b.left - b.width * 0.15) / (b.width * 0.7)));
    target = Math.round(100 - f * 100); held = 3.6;
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') target = Math.max(0, target - step);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') target = Math.min(100, target + step);
    else return;
    e.preventDefault(); held = 3.6;
  };
  stage.addEventListener('keydown', onKey);
  const stop = loop(stage, (dt, _t, calm) => {
    if (held > 0) held -= dt;
    else if (!calm) { clock += dt; if (clock > 3.4) { clock = 0; idx = (idx + 1) % SCORES.length; target = SCORES[idx].s; } }
    score = follow(score, target, dt, 0.6, calm);
    car.setAttribute('transform', translateAlong(P, [-camX(score), 0, 0]));
    spring(tip, CAR_TOP + camH(score), dt, 420, 30, calm);
    plunger.setAttribute('transform', translateAlong(P, [0, 0, tip.at]));
    const w = ((tip.at - CAR_TOP - LOW) / RISE) * 0.5;
    const a = (Math.max(0, w) / 0.5) * Math.PI * 2 * 0.999;
    needle.setAttribute('d', lineOnTop([DIAL.x - Math.sin(a) * 3, DIAL.y + Math.cos(a) * 3], [DIAL.x + Math.sin(a) * (DIAL.R - 3.6), DIAL.y - Math.cos(a) * (DIAL.R - 3.6)], DIAL.z + DIAL.h + 0.2, P));
    const s = Math.round(score);
    say(`Score ${s} · ${Math.round(wasteOf(s) * 100)}% waste`);
  });
  return () => { stop(); stage.removeEventListener('keydown', onKey); };
}
