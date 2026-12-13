import { useEffect, useRef, useState } from 'react';

/* The landing hero: a sunny Chicago skyline over Lake Michigan (hero-skyline.jpg, 1280 x 768).
   Laid out like object-fit: cover; every moving layer sits in the same box, placed in picture
   pixels, so the motion stays on the right spot at every size.
   Motion: a slow zoom and a little pointer parallax; sunlight sparkling on the lake, clipped to
   the water; glints running down the glass towers; birds crossing.
   Everything stops off screen, in a hidden tab, or under reduced motion. */

const IMG = './hero-skyline.jpg';
const IW = 1280, IH = 768, AR = IW / IH;

// The lake, traced in picture pixels.
const LAKE: [number, number][] = [[0, 392], [312, 392], [305, 440], [360, 456], [440, 478], [505, 492], [530, 512], [515, 545], [470, 575], [400, 615], [300, 650], [180, 680], [60, 700], [0, 705]];
// Glass towers that catch the sun: [x, top, bottom] in picture pixels.
const GLASS: [number, number, number][] = [[580, 240, 400], [795, 300, 420], [1092, 300, 400], [744, 395, 580], [676, 435, 580], [922, 350, 440]];

export function SkylineScene() {
  const host = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0, x: 0, y: 0 });
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const el = host.current!;
    const fit = () => {
      const W = el.clientWidth, H = el.clientHeight;
      let w = W * 1.04, h = w / AR; // a little bleed for the parallax
      if (h < H * 1.04) { h = H * 1.04; w = h * AR; }
      const x = W < 700 ? -(w - W) * 0.5 : -(w - W) / 2;
      setBox({ w, h, x, y: (H - h) * 0.5 });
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

  // Canvas over the whole picture: lake sparkles (clipped to the lake) and glints on glass.
  useEffect(() => {
    const c = cv.current; if (!c || !box.w) return;
    const g = c.getContext('2d')!;
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    const k = box.w / IW;
    c.width = Math.round(box.w * dpr); c.height = Math.round(box.h * dpr);
    g.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); // draw in picture pixels
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const inLake = (x: number, y: number) => { let ins = false; for (let i = 0, j = LAKE.length - 1; i < LAKE.length; j = i++) { const [xi, yi] = LAKE[i], [xj, yj] = LAKE[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins; } return ins; };
    const sparks: { x: number; y: number; ph: number; sp: number; len: number }[] = [];
    while (sparks.length < 260) { const x = rnd() * 540, y = 392 + rnd() * 315; if (inLake(x, y)) { const depth = (y - 392) / 315; sparks.push({ x, y, ph: rnd() * 6.28, sp: 1.2 + rnd() * 2.2, len: 2 + depth * 9 }); } }
    let raf = 0, visible = true, run = !reduce; const t0 = performance.now();
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && run && !raf) raf = requestAnimationFrame(draw); });
    io.observe(c);
    const vis = () => { if (!document.hidden && visible && run && !raf) raf = requestAnimationFrame(draw); };
    document.addEventListener('visibilitychange', vis);
    function draw(now: number) {
      raf = 0;
      const t = (now - t0) / 1000;
      g.clearRect(0, 0, IW, IH);
      g.save();
      g.beginPath(); LAKE.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
      g.lineCap = 'round';
      for (const p of sparks) {
        const a = Math.max(0, Math.sin(t * p.sp + p.ph)) ** 8;
        if (a < 0.03) continue;
        const depth = (p.y - 392) / 315;
        const x = p.x + Math.sin(t * 0.5 + p.ph) * 3;
        g.strokeStyle = `rgba(255,255,255,${(a * 0.85).toFixed(3)})`;
        g.lineWidth = 0.8 + depth * 1.4;
        g.beginPath(); g.moveTo(x - p.len, p.y); g.lineTo(x + p.len, p.y); g.stroke();
      }
      // a slow swell of light drifting along the water
      const sx = ((t * 18) % 700) - 80;
      const grd = g.createLinearGradient(sx - 90, 0, sx + 90, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(0.5, 'rgba(255,255,255,0.10)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(sx - 90, 392, 180, 320);
      g.restore();
      // glints sliding down the glass towers, one tower at a time
      GLASS.forEach(([x, top, bot], i) => {
        const cyc = (t * 0.22 + i * 0.37) % 1.6;
        if (cyc > 1) return;
        const y = top + (bot - top) * cyc;
        const a = Math.sin(cyc * Math.PI) * 0.55;
        const grad = g.createLinearGradient(0, y - 26, 0, y + 26);
        grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(0.5, `rgba(255,255,255,${a.toFixed(3)})`); grad.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grad; g.fillRect(x - 9, y - 26, 18, 52);
      });
      if (run && visible && !document.hidden) raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [box.w, box.h, reduce]);

  return (
    <div ref={host} className="absolute inset-0 overflow-hidden" aria-hidden="true" style={{ background: '#1f43c6' }}>
      <div ref={boxRef} className="absolute" style={{ left: box.x, top: box.y, width: box.w, height: box.h }}>
        <div className={`absolute inset-0 ${reduce ? '' : 'animate-[lake-zoom_40s_ease-in-out_infinite_alternate]'}`} style={{ transformOrigin: '55% 55%' }}>
          <img src={IMG} alt="" className="absolute inset-0 w-full h-full select-none" draggable={false} />
          <canvas ref={cv} className="absolute inset-0 w-full h-full" />
          {/* birds */}
          {!reduce && [0, 1, 2, 3].map((k) => (
            <svg key={k} className="absolute animate-[lake-bird_linear_infinite]" style={{ top: `${14 + k * 4}%`, left: 0, width: '1.4%', animationDuration: `${34 + k * 8}s`, animationDelay: `${-k * 11}s` }} viewBox="0 0 20 8">
              <path d="M1 6 Q5 1 10 5 Q15 1 19 6" fill="none" stroke="rgba(10,20,60,0.75)" strokeWidth="1.2" strokeLinecap="round" className="animate-[lake-flap_0.8s_ease-in-out_infinite]" style={{ transformOrigin: '10px 5px' }} />
            </svg>
          ))}
        </div>
      </div>
      {/* deepen the left of the sky so white type reads clearly */}
      <div className="absolute inset-0 pointer-events-none hidden md:block" style={{ background: 'radial-gradient(48% 52% at 24% 54%, rgba(6,18,70,0.55) 0%, rgba(6,18,70,0.28) 55%, rgba(6,18,70,0) 100%), linear-gradient(90deg, rgba(6,18,70,0.5) 0%, rgba(6,18,70,0.3) 36%, rgba(6,18,70,0) 62%), linear-gradient(180deg, rgba(6,18,70,0.28) 0%, rgba(6,18,70,0) 16%)' }} />
      <div className="absolute inset-0 pointer-events-none md:hidden" style={{ background: 'linear-gradient(180deg, rgba(6,18,70,0.45) 0%, rgba(6,18,70,0.55) 55%, rgba(6,18,70,0.15) 85%, rgba(6,18,70,0) 100%)' }} />
    </div>
  );
}

export default SkylineScene;
