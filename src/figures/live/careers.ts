import { translateAlong } from '../../iso/iso-kit';
import { loop, follow, tour } from '../runtime';

export function mount(stage: HTMLElement, say: (t: string) => void, d: any) {
  const svg = stage.querySelector('svg')!;
  const { P, ROLES, RULE_Y, SQX } = d;
  const rule = svg.querySelector('[data-part="rule"]')!;
  const sq = svg.querySelector('[data-part="square"]')!;
  let i = 0, x = SQX[0], y = RULE_Y[0];
  const text = (n: number) => `Role ${n + 1} · ${ROLES[n]}`;
  const T = tour(stage, ROLES.length, 3, (n) => { i = n; say(text(n)); });
  say(text(0));
  const stop = loop(stage, (dt, _t, calm) => {
    T.tick(dt, calm);
    x = follow(x, SQX[i], dt, 0.5, calm);
    y = follow(y, RULE_Y[i], dt, 0.5, calm);
    rule.setAttribute('transform', translateAlong(P, [0, y, 0]));
    sq.setAttribute('transform', translateAlong(P, [x, 0, 0]));
  });
  return () => { stop(); T.stop(); };
}
