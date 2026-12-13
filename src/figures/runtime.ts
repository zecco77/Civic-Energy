// Frame loop shared by the figures: runs only while the figure is on screen, eases with real time,
// and goes still under reduced motion.
export type Tick = (dt: number, t: number, calm: boolean) => void;

export function loop(stage: Element, tick: Tick) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, last = 0, t = 0, visible = false;
  const step = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
    last = now; t += dt;
    tick(dt, t, still.matches);
    frame = visible ? requestAnimationFrame(step) : 0;
  };
  const io = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible && !frame) { last = 0; frame = requestAnimationFrame(step); }
  }, { rootMargin: '80px 0px' });
  io.observe(stage);
  return () => { io.disconnect(); cancelAnimationFrame(frame); };
}

export const follow = (v: number, target: number, dt: number, seconds: number, calm: boolean) => (calm ? target : v + (target - v) * (1 - Math.exp(-dt / seconds)));

export function spring(s: { at: number; rate: number }, target: number, dt: number, stiff = 260, damp = 24, calm = false) {
  if (calm) { s.at = target; s.rate = 0; return; }
  for (let i = 0; i < 4; i++) { s.rate += ((target - s.at) * stiff - s.rate * damp) * dt / 4; s.at += s.rate * dt / 4; }
}

/** Idle tour that pauses while the reader steers, and resumes after a quiet spell. */
export function tour(stage: HTMLElement, count: number, every: number, onPick: (i: number, by: 'tour' | 'user') => void) {
  let idx = 0, held = 0, clock = 0;
  const pick = (i: number, by: 'tour' | 'user') => { idx = ((i % count) + count) % count; onPick(idx, by); };
  const user = (i: number) => { held = 3.6; pick(i, 'user'); };
  const onMove = (e: PointerEvent) => {
    const b = stage.getBoundingClientRect();
    const f = Math.min(0.999, Math.max(0, (e.clientX - b.left) / b.width));
    const i = Math.floor(f * count);
    if (i !== idx || held <= 0) user(i);
  };
  const onKey = (e: KeyboardEvent) => {
    let to: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = idx + 1;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = idx - 1;
    if (e.key === 'Home') to = 0;
    if (e.key === 'End') to = count - 1;
    if (to === null) return;
    e.preventDefault(); user(Math.min(count - 1, Math.max(0, to)));
  };
  stage.addEventListener('keydown', onKey);
  return {
    tick(dt: number, calm: boolean) {
      if (held > 0) { held -= dt; return; }
      if (calm) return;
      clock += dt;
      if (clock >= every) { clock = 0; pick(idx + 1, 'tour'); }
    },
    get index() { return idx; },
    stop() { stage.removeEventListener('keydown', onKey); },
  };
}
