import { useEffect, useRef, useState } from 'react';

/* The landing hero: an engraved Chicago lakefront (hero-lakefront.jpg, 1344 x 756) brought to life.
   The picture is laid out like object-fit: cover, and every moving layer sits in the same box,
   placed in percentages of the picture, so the motion stays on the right spot at every size.
   Motion: a slow zoom and a little pointer parallax; shimmer drifting across the lake; orange glints
   in the sun's reflection; the sun's rays turning; a few office windows lighting up; birds crossing.
   Everything stops when the hero is off screen, the tab is hidden, or reduced motion is on. */

export const LAKE_PAPER = '#F7F1E5';
const IMG = './hero-lakefront.jpg';
const AR = 1344 / 756;
const INK = '8,46,41';
const ORANGE = '255,117,0';

// Windows on real towers, in picture percentages: [x, y, w, h]
const WINDOWS: [number, number, number, number][] = [
  [17.4, 33, 0.45, 0.9], [18.9, 38.5, 0.45, 0.9], [17.9, 45, 0.45, 0.9], [19.6, 50.5, 0.45, 0.9],
  [38.4, 50, 0.4, 0.8], [40.9, 54, 0.4, 0.8], [39.6, 47.8, 0.4, 0.8],
  [46.1, 49.5, 0.4, 0.8], [47.9, 54.5, 0.4, 0.8],
  [58.9, 46, 0.35, 0.8], [60.2, 51.5, 0.35, 0.8], [59.3, 56, 0.35, 0.8],
  [52.8, 53, 0.4, 0.8], [55.6, 55.5, 0.4, 0.8],
  [66.4, 57, 0.35, 0.7], [69.9, 59.5, 0.35, 0.7],
  [3.6, 54, 0.4, 0.8], [6.4, 58.5, 0.4, 0.8], [9.8, 56.5, 0.4, 0.8],
  [27.6, 52, 0.4, 0.8], [33.2, 55, 0.4, 0.8],
];

export function LakefrontScene() {
  const host = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const water = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0, x: 0, y: 0 });
  const [lit, setLit] = useState<boolean[]>(() => WINDOWS.map((_, i) => i % 4 === 0));
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cover layout: the picture fills the hero, anchored so the skyline stays in view on narrow screens.
  useEffect(() => {
    const el = host.current!;
    const fit = () => {
      const W = el.clientWidth, H = el.clientHeight;
      let w = W, h = W / AR;
      if (h < H) { h = H; w = H * AR; }
      // keep the right half (the lake and sun) in view on phones, centre on wide screens
      const x = W >= w ? 0 : W < 700 ? -(w - W) * 0.62 : -(w - W) / 2;
      setBox({ w, h, x, y: (H - h) * 0.55 });
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Pointer parallax on the picture box (desktop only, eased).
  useEffect(() => {
    if (reduce) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; tx = (e.clientX / innerWidth - 0.5) * -10; ty = (e.clientY / innerHeight - 0.5) * -6; };
    const loop = () => { cx += (tx - cx) * 0.05; cy += (ty - cy) * 0.05; if (boxRef.current) boxRef.current.style.translate = `${cx.toFixed(2)}px ${cy.toFixed(2)}px`; raf = requestAnimationFrame(loop); };
    addEventListener('pointermove', move); raf = requestAnimationFrame(loop);
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, [reduce]);

  // Windows: one at a time turns on or off, like an evening office tower.
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setLit((l) => { const n = [...l]; const i = Math.floor(Math.random() * n.length); n[i] = !n[i]; return n; }), 900);
    return () => clearInterval(t);
  }, [reduce]);

  // Water: engraved shimmer strokes drifting along the lake, and glints under the sun.
  useEffect(() => {
    const c = water.current; if (!c || !box.w) return;
    const g = c.getContext('2d')!;
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    const W = box.w, H = box.h * 0.29; // lake = bottom 29% of the picture
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // stable pseudo-random strokes
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const rows = Array.from({ length: Math.round(H / 5) }, (_, r) => {
      const depth = r / (H / 5); // 0 at the shore, 1 at the front
      return { y: r * 5 + 3, speed: 6 + depth * 18, dashes: Array.from({ length: 14 + Math.round(depth * 10) }, () => ({ x: rnd() * W, len: 8 + rnd() * (20 + depth * 60), ph: rnd() * 6.28 })) };
    });
    const sunX = W * 0.837;
    let raf = 0, t0 = performance.now(), visible = true, run = !reduce;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && run && !raf) raf = requestAnimationFrame(draw); }, { threshold: 0 });
    io.observe(c);
    const vis = () => { if (!document.hidden && visible && run && !raf) raf = requestAnimationFrame(draw); };
    document.addEventListener('visibilitychange', vis);
    function draw(now: number) {
      raf = 0;
      const t = (now - t0) / 1000;
      g.clearRect(0, 0, W, H);
      g.lineCap = 'round';
      for (const row of rows) {
        const depth = row.y / H;
        g.lineWidth = 0.6 + depth * 0.7;
        for (const d of row.dashes) {
          const x = ((d.x + t * row.speed) % (W + 80)) - 40;
          const a = (0.05 + 0.07 * depth) * (0.55 + 0.45 * Math.sin(t * 1.3 + d.ph));
          g.strokeStyle = `rgba(${INK},${a.toFixed(3)})`;
          g.beginPath(); g.moveTo(x, row.y + Math.sin(t * 0.9 + d.ph) * 0.8); g.lineTo(x + d.len, row.y + Math.sin(t * 0.9 + d.ph + 0.6) * 0.8); g.stroke();
        }
        // glints in the sun's path: a narrow column that widens toward the viewer
        const half = 18 + depth * W * 0.06;
        for (let k = 0; k < 3; k++) {
          const ph = row.y * 0.37 + k * 2.1;
          const a = Math.max(0, Math.sin(t * 2.2 + ph)) ** 6 * (0.55 - depth * 0.25);
          if (a < 0.02) continue;
          const gx = sunX + Math.sin(ph * 3.7) * half;
          g.strokeStyle = `rgba(${ORANGE},${a.toFixed(3)})`;
          g.lineWidth = 1.2;
          g.beginPath(); g.moveTo(gx - 5 - depth * 8, row.y); g.lineTo(gx + 5 + depth * 8, row.y); g.stroke();
        }
      }
      if (run && visible && !document.hidden) raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    if (reduce) { run = false; }
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [box.w, box.h, reduce]);

  const pct = (v: number, of: number) => (v / 100) * of;

  return (
    <div ref={host} className="absolute inset-0 overflow-hidden" aria-hidden="true" style={{ background: LAKE_PAPER }}>
      <div ref={boxRef} className="absolute" style={{ left: box.x, top: box.y, width: box.w, height: box.h }}>
        <div className={`absolute inset-0 ${reduce ? '' : 'animate-[lake-zoom_40s_ease-in-out_infinite_alternate]'}`} style={{ transformOrigin: '62% 60%' }}>
          <img src={IMG} alt="" className="absolute inset-0 w-full h-full select-none" draggable={false} />

          {/* sky: two soft engraved cloud bands drifting slowly */}
          {!reduce && [[14, 22, 70], [24, 16, 95]].map(([y, w, dur], k) => (
            <svg key={k} className="absolute animate-[lake-cloud_linear_infinite]" style={{ top: `${y}%`, left: 0, width: `${w}%`, height: '5%', animationDuration: `${dur}s`, animationDelay: `${-k * 31}s` }} viewBox="0 0 200 20" preserveAspectRatio="none">
              {[3, 7, 11, 15].map((yy, i) => <line key={i} x1={20 + i * 9} x2={180 - i * 13} y1={yy} y2={yy} stroke={`rgba(${INK},0.16)`} strokeWidth="0.6" strokeLinecap="round" />)}
            </svg>
          ))}

          {/* the sun: a soft glow breathing, and a ring of rays turning */}
          <div className="absolute" style={{ left: `${83.7}%`, top: `${42.6}%`, width: pct(9, box.w), height: pct(9, box.w), translate: '-50% -50%' }}>
            <div className={`absolute inset-[18%] rounded-full ${reduce ? '' : 'animate-[lake-glow_6s_ease-in-out_infinite]'}`} style={{ background: `radial-gradient(circle, rgba(${ORANGE},0.28) 0%, rgba(${ORANGE},0.08) 45%, transparent 70%)` }} />
            <svg viewBox="-50 -50 100 100" className={`absolute inset-0 w-full h-full ${reduce ? '' : 'animate-[spin_80s_linear_infinite]'}`}>
              {Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2, r1 = 26, r2 = i % 2 ? 36 : 42; return <line key={i} x1={Math.cos(a) * r1} y1={Math.sin(a) * r1} x2={Math.cos(a) * r2} y2={Math.sin(a) * r2} stroke={`rgba(${ORANGE},0.55)`} strokeWidth="0.7" strokeLinecap="round" />; })}
            </svg>
          </div>

          {/* windows lighting up */}
          {WINDOWS.map(([x, y, w, h], i) => (
            <span key={i} className="absolute transition-opacity duration-[1400ms]" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, background: `rgb(${ORANGE})`, opacity: lit[i] ? 0.85 : 0, boxShadow: `0 0 6px rgba(${ORANGE},0.6)` }} />
          ))}

          {/* lake shimmer */}
          <canvas ref={water} className="absolute left-0 w-full" style={{ top: '71%', height: '29%' }} />

          {/* birds crossing the sky */}
          {!reduce && [0, 1, 2].map((k) => (
            <svg key={k} className="absolute animate-[lake-bird_linear_infinite]" style={{ top: `${20 + k * 5}%`, left: 0, width: '1.6%', animationDuration: `${38 + k * 9}s`, animationDelay: `${-k * 13}s` }} viewBox="0 0 20 8">
              <path d="M1 6 Q5 1 10 5 Q15 1 19 6" fill="none" stroke={`rgba(${INK},0.7)`} strokeWidth="1.1" strokeLinecap="round" className="animate-[lake-flap_0.9s_ease-in-out_infinite]" style={{ transformOrigin: '10px 5px' }} />
            </svg>
          ))}
        </div>
      </div>
      {/* fade the picture's edges into the paper so it never looks pasted on */}
      <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: `inset 0 0 80px 30px ${LAKE_PAPER}` }} />
    </div>
  );
}

export default LakefrontScene;
