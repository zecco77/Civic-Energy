import { translateAlong } from '../../iso/iso-kit';
import { loop, spring, tour } from '../runtime';

export function mount(stage: HTMLElement, say: (t: string) => void, d: any) {
  const svg = stage.querySelector('svg')!;
  const { P, BOOKS, PULL } = d;
  const host = svg.querySelector('[data-part="books"]')!;
  const books = [...svg.querySelectorAll('[data-book]')];
  let out = 0;
  const pos = books.map((_, i) => ({ at: i === 0 ? PULL : 0, rate: 0 }));
  const text = (i: number) => `${BOOKS[i].title} · ${BOOKS[i].pub ? 'on Medium' : 'coming soon'}`;
  const T = tour(stage, BOOKS.length, 3, (i) => { out = i; say(text(i)); });
  say(text(0));
  let order = '', lit = -1;
  const stop = loop(stage, (dt, _t, calm) => {
    T.tick(dt, calm);
    books.forEach((b, i) => { spring(pos[i], i === out ? PULL : 0, dt, 140, 20, calm); b.setAttribute('transform', translateAlong(P, [0, Math.max(0, pos[i].at), 0])); });
    // the book furthest out is drawn last; the rest keep their row order
    const most = pos.reduce((m, p, i) => (p.at > pos[m].at ? i : m), 0);
    const key = String(most);
    if (key !== order) { order = key; books.forEach((b, i) => i !== most && host.appendChild(b)); host.appendChild(books[most]); }
    const on = pos[out].at > PULL * 0.6 ? out : -1;
    if (on !== lit) { lit = on; books.forEach((b, i) => b.querySelectorAll('.iso-solid').forEach((s) => (i === on ? s.setAttribute('data-lit', '') : s.removeAttribute('data-lit')))); }
  });
  return () => { stop(); T.stop(); };
}
