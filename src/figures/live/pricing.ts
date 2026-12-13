// @ts-ignore shared with the build
import { makeParts, GEARS, LIFT } from '../../../figures/pricing/parts.mjs';
import { translateAlong } from '../../iso/iso-kit';
import { loop, follow } from '../runtime';

const TAU = Math.PI * 2;

export function mount(stage: HTMLElement, say: (t: string) => void, d: any) {
  const svg = stage.querySelector('svg')!;
  const g = (n: string) => svg.querySelector(`[data-gear="${n}"]`)!;
  const P = d.P;
  const parts = makeParts(P);
  let m = 0, rate = 1 / 0.55, paused = false, hold = 0, lift = 0;
  const onKey = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); paused = !paused; } };
  stage.addEventListener('keydown', onKey);
  let speed = 1;
  const civic = g('civic');
  const civicGear = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  while (civic.childNodes.length > 1) civic.removeChild(civic.lastChild!);
  civic.appendChild(civicGear);
  const stop = loop(stage, (dt, _t, calm) => {
    speed = follow(speed, paused || calm ? 0 : 1, dt, 0.35, false);
    if (hold > 0) { hold -= dt; if (hold <= 0) m = 0; }
    else { m += dt * rate * speed; if (m >= 42) { m = 42; hold = 2.2; } }
    const phase = m * TAU;
    const civicOn = m < 36;
    lift = follow(lift, civicOn ? 0 : LIFT, dt, 0.4, calm);
    const civicTurns = Math.min(m, 36) * 0.2 * TAU;
    g('input').innerHTML = parts.gear('input', phase) + parts.pinion(phase);
    g('crank').innerHTML = parts.crank(phase);
    g('owner').innerHTML = parts.gear('owner', -phase * 0.8 + Math.PI / GEARS.owner.teeth, { tone: 'hi' });
    g('civic').setAttribute('transform', translateAlong(P, [0, 0, lift]));
    civicGear.innerHTML = parts.gear('civic', -civicTurns + Math.PI / GEARS.civic.teeth, { tone: 'hi', lit: true });
    const step = Math.floor(m) + Math.min(1, (m % 1) / 0.18);
    g('month').innerHTML = parts.monthWheel(-(Math.min(step, 42) / 36) * TAU);
    const mm = Math.min(42, Math.floor(m) + 1);
    say(mm <= 36 ? `Month ${mm} of 36 · 80% yours, 20% fee` : `Month ${mm} · fee ended · 100% yours`);
  });
  return () => { stop(); stage.removeEventListener('keydown', onKey); };
}
