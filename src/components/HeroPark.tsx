import { useEffect, useRef, useState } from 'react';

/* The landing hero: Grant Park and Buckingham Fountain in front of the Chicago skyline, at golden
   hour (hero-park.jpg, 1280 x 768). Laid out like object-fit: cover; every moving layer is drawn
   in picture pixels inside the same box, so the motion stays put at every screen size.
   Motion: a slow zoom and pointer parallax; the fountain spraying; the low sun breathing; soft
   clouds drifting; warm motes of light floating over the park; birds crossing.
   Everything stops off screen, in a hidden tab, or under reduced motion. */

export const PARK_PAPER = '#F4F1E8';
const IMG = './hero-park.jpg';
const IW = 1280, IH = 768, AR = IW / IH;
const SUN = { x: 1030, y: 418 };
const FOUNTAIN = { x: 428, y: 548, rim: 586 };

export function ParkScene() {
  const host = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0, x: 0, y: 0 });
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const el = host.current!;
    const fit = () => {
      const W = el.clientWidth, H = el.clientHeight;
      let w = W * 1.04, h = w / AR;
      if (h < H * 1.04) { h = H * 1.04; w = h * AR; }
      const x = W < 700 ? -(w - W) * 0.42 : -(w - W) / 2;
      setBox({ w, h, x, y: (H - h) * 0.6 });
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (reduce) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; tx = (e.clientX / innerWidth - 0.5) * -14; ty = (e.clientY / innerHeight - 0.5) * -8; };
    const loop = () => { cx += (tx - cx) * 0.05; cy += (ty - cy) * 0.05; if (boxRef.current) boxRef.current.style.translate = `${cx.toFixed(2)}px ${cy.toFixed(2)}px`; raf = requestAnimationFrame(loop); };
    addEventListener('pointermove', move); raf = requestAnimationFrame(loop);
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, [reduce]);

  useEffect(() => {
    const c = cv.current; if (!c || !box.w) return;
    const g = c.getContext('2d')!;
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    const k = box.w / IW;
    c.width = Math.round(box.w * dpr); c.height = Math.round(box.h * dpr);
    g.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
    let s = 3; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);

    // fountain droplets: a central jet and four small side jets
    const drops = Array.from({ length: 170 }, () => ({ t: rnd(), side: rnd() < 0.6 ? 0 : (rnd() < 0.5 ? -1 : 1), spread: (rnd() - 0.5), life: 1.1 + rnd() * 0.7 }));
    // motes of warm light
    const motes = Array.from({ length: 46 }, () => ({ x: rnd() * IW, y: 380 + rnd() * 360, r: 0.8 + rnd() * 1.8, sp: 4 + rnd() * 10, ph: rnd() * 6.28 }));
    // clouds: soft blobs that drift right
    const clouds = [{ y: 300, w: 260, sp: 3.2, x0: 40 }, { y: 268, w: 230, sp: 2.4, x0: 1080 }, { y: 180, w: 200, sp: 1.8, x0: 520 }];

    let raf = 0, visible = true; const run = !reduce; const t0 = performance.now();
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && run && !raf) raf = requestAnimationFrame(draw); });
    io.observe(c);
    const vis = () => { if (!document.hidden && visible && run && !raf) raf = requestAnimationFrame(draw); };
    document.addEventListener('visibilitychange', vis);

    function blob(x: number, y: number, w: number, a: number) {
      for (const [dx, dy, rr] of [[0, 0, 0.32], [-0.22, 0.05, 0.24], [0.24, 0.06, 0.22], [0.08, -0.08, 0.2]] as const) {
        const r = w * rr, gx = x + dx * w, gy = y + dy * w;
        const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r);
        gr.addColorStop(0, `rgba(255,236,220,${a})`); gr.addColorStop(1, 'rgba(255,236,220,0)');
        g.fillStyle = gr; g.beginPath(); g.ellipse(gx, gy, r, r * 0.42, 0, 0, Math.PI * 2); g.fill();
      }
    }

    function draw(now: number) {
      raf = 0;
      const t = (now - t0) / 1000;
      g.clearRect(0, 0, IW, IH);
      // sun glow breathing
      const pulse = 0.5 + 0.5 * Math.sin(t * 0.8);
      const sg = g.createRadialGradient(SUN.x, SUN.y, 0, SUN.x, SUN.y, 170 + pulse * 25);
      sg.addColorStop(0, `rgba(255,214,170,${0.32 + pulse * 0.12})`); sg.addColorStop(0.4, 'rgba(255,200,150,0.10)'); sg.addColorStop(1, 'rgba(255,200,150,0)');
      g.fillStyle = sg; g.fillRect(SUN.x - 220, SUN.y - 220, 440, 440);
      // clouds
      for (const cl of clouds) { const x = ((cl.x0 + t * cl.sp) % (IW + cl.w * 2)) - cl.w; blob(x, cl.y, cl.w, 0.55); }
      // fountain
      for (const d of drops) {
        const p = ((t / d.life + d.t) % 1);
        const h = d.side === 0 ? 46 : 18;
        const x0 = FOUNTAIN.x + d.side * 26, y0 = FOUNTAIN.y - (d.side === 0 ? 10 : 0);
        const x = x0 + d.spread * (d.side === 0 ? 70 : 30) * p + d.side * 22 * p;
        const y = y0 - h * 4 * p * (1 - p) + (FOUNTAIN.rim - y0) * p * p;
        const a = Math.sin(p * Math.PI) * 0.8;
        g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        g.beginPath(); g.arc(x, y, d.side === 0 ? 1.4 : 1.1, 0, Math.PI * 2); g.fill();
      }
      // mist at the basin
      const mg = g.createRadialGradient(FOUNTAIN.x, FOUNTAIN.rim - 8, 0, FOUNTAIN.x, FOUNTAIN.rim - 8, 70);
      mg.addColorStop(0, `rgba(255,255,255,${0.22 + 0.06 * Math.sin(t * 2)})`); mg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = mg; g.beginPath(); g.ellipse(FOUNTAIN.x, FOUNTAIN.rim - 8, 80, 22, 0, 0, Math.PI * 2); g.fill();
      // motes of warm light drifting up
      for (const m of motes) {
        const y = m.y - ((t * m.sp) % 160);
        const x = m.x + Math.sin(t * 0.6 + m.ph) * 8;
        const a = (0.35 + 0.35 * Math.sin(t * 1.4 + m.ph)) * Math.min(1, (y - 300) / 80);
        if (a <= 0) continue;
        g.fillStyle = `rgba(255,214,150,${a.toFixed(3)})`;
        g.beginPath(); g.arc(x, y, m.r, 0, Math.PI * 2); g.fill();
      }
      if (run && visible && !document.hidden) raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [box.w, box.h, reduce]);

  return (
    <div ref={host} className="absolute inset-0 overflow-hidden" aria-hidden="true" style={{ background: PARK_PAPER }}>
      <div ref={boxRef} className="absolute" style={{ left: box.x, top: box.y, width: box.w, height: box.h }}>
        <div className={`absolute inset-0 ${reduce ? '' : 'animate-[lake-zoom_40s_ease-in-out_infinite_alternate]'}`} style={{ transformOrigin: '45% 70%' }}>
          <img src={IMG} alt="" className="absolute inset-0 w-full h-full select-none" draggable={false} />
          <canvas ref={cv} className="absolute inset-0 w-full h-full" />
          {!reduce && [0, 1, 2].map((k) => (
            <svg key={k} className="absolute animate-[lake-bird_linear_infinite]" style={{ top: `${16 + k * 5}%`, left: 0, width: '1.4%', animationDuration: `${36 + k * 9}s`, animationDelay: `${-k * 12}s` }} viewBox="0 0 20 8">
              <path d="M1 6 Q5 1 10 5 Q15 1 19 6" fill="none" stroke="rgba(8,46,41,0.6)" strokeWidth="1.1" strokeLinecap="round" className="animate-[lake-flap_0.85s_ease-in-out_infinite]" style={{ transformOrigin: '10px 5px' }} />
            </svg>
          ))}
        </div>
      </div>
      {/* a cream wash behind the words, so the skyline never fights the type */}
      <div className="absolute inset-0 pointer-events-none hidden md:block" style={{ background: `radial-gradient(50% 46% at 22% 42%, ${PARK_PAPER}eb 0%, ${PARK_PAPER}a6 52%, ${PARK_PAPER}00 100%)` }} />
      <div className="absolute inset-0 pointer-events-none md:hidden" style={{ background: `linear-gradient(180deg, ${PARK_PAPER}e6 0%, ${PARK_PAPER}d0 58%, ${PARK_PAPER}40 80%, ${PARK_PAPER}00 100%)` }} />
    </div>
  );
}

export default ParkScene;
