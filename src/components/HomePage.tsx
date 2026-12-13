import { useEffect, useMemo, useRef, useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, useInView, MotionValue } from 'motion/react';
import { ArrowRight, Search, Gauge, BadgePercent, HardHat, FileSignature, LineChart, Store, Activity, ShieldCheck, Users, Eye, Scale, Zap, Plus, Minus, Loader2, Building2 } from '../icons';
import { searchBuilding, BenchmarkingData } from '../services/chicagoData';

// Cinematic home page for Civic Energy: dark hero, scroll-driven transitions,
// pinned scenes and reveals. Colours: Civic ink green, orange accent, cream paper.

const INK = '#082E29';
const NIGHT = '#04110F';
const ACCENT = '#FF7500';
const PAPER = '#F5F0E4';

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- Preloader ---------------- */
function Preloader({ onDone }: { onDone: () => void }) {
  const N = 12;
  const order = useMemo(() => Array.from({ length: N * N }, (_, i) => i).sort(() => Math.random() - 0.5), []);
  const [lit, setLit] = useState(0);
  const [hide, setHide] = useState(false);
  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1300);
      setLit(Math.round(p * N * N));
      if (p < 1) raf = requestAnimationFrame(tick);
      else { setHide(true); setTimeout(onDone, 500); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const on = new Set(order.slice(0, lit));
  return (
    <div className={`fixed inset-0 z-[200] flex flex-col items-center justify-center transition-opacity duration-500 ${hide ? 'opacity-0 pointer-events-none' : ''}`} style={{ background: NIGHT }}>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${N}, 8px)` }}>
        {Array.from({ length: N * N }, (_, i) => {
          const r = Math.floor(i / N) - 5.5, c = (i % N) - 5.5;
          const inside = Math.hypot(r, c) < 6.2;
          return <span key={i} className="w-2 h-2 rounded-full transition-colors duration-200" style={{ background: inside ? (on.has(i) ? ACCENT : 'rgba(255,255,255,0.12)') : 'transparent' }} />;
        })}
      </div>
      <p className="mt-8 font-code text-xs tracking-[0.2em] text-white/60">CIVIC ENERGY {String(Math.round((lit / (N * N)) * 100)).padStart(3, '0')}%</p>
    </div>
  );
}

/* ---------------- Custom cursor ---------------- */
function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    let x = -100, y = -100, rx = -100, ry = -100, big = false, raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      big = !!(e.target as HTMLElement).closest?.('a,button,input,summary,[role=button]');
    };
    const loop = () => {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
      if (ring.current) ring.current.style.transform = `translate(${rx - 22}px, ${ry - 22}px) scale(${big ? 1.6 : 1})`;
      if (dot.current) dot.current.style.transform = `translate(${x - 2}px, ${y - 2}px)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', move);
    raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, []);
  return (
    <>
      <div ref={ring} className="hidden [@media(pointer:fine)]:block fixed top-0 left-0 z-[150] w-11 h-11 rounded-full border border-current pointer-events-none mix-blend-difference text-white transition-[scale] duration-200" />
      <div ref={dot} className="hidden [@media(pointer:fine)]:block fixed top-0 left-0 z-[150] w-1 h-1 rounded-full bg-white pointer-events-none mix-blend-difference" />
    </>
  );
}

/* ---------------- Hero globe ---------------- */
const SPOTS: [string, number, number][] = [
  ['THE LOOP', 0.2, -0.35], ['RIVER NORTH', 0.45, -0.15], ['WEST LOOP', 0.1, -0.7], ['HYDE PARK', -0.35, -0.25],
  ['PILSEN', -0.1, -0.85], ['LINCOLN PARK', 0.7, -0.4], ['BRONZEVILLE', -0.2, -0.5],
];
function GridGlobe() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!;
    let W = 0, H = 0, dpr = 1, raf = 0, t = 0, last = performance.now();
    const still = reduceMotion();
    const size = () => {
      const r = cv.getBoundingClientRect();
      W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = W * dpr; cv.height = H * dpr;
    };
    const pts: [number, number][] = [];
    for (let lat = -80; lat <= 80; lat += 6) for (let lon = 0; lon < 360; lon += 6) pts.push([lat * Math.PI / 180, lon * Math.PI / 180]);
    const arcs = Array.from({ length: 7 }, (_, i) => ({ a: i, b: (i + 2 + (i % 3)) % SPOTS.length, off: Math.random() }));
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!still) t += dt;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const R = W < 768 ? W * 0.9 : Math.min(W * 0.36, H * 0.6);
      const cx = W < 768 ? W * 0.5 : W * 0.8, cy = W < 768 ? H * 1.08 : H * 0.6;
      const g = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.12);
      g.addColorStop(0, 'rgba(255,117,0,0)'); g.addColorStop(0.45, 'rgba(255,117,0,0.55)'); g.addColorStop(0.6, 'rgba(255,170,90,0.25)'); g.addColorStop(1, 'rgba(255,117,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.12, 0, Math.PI * 2); ctx.fill();
      const body = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.4, R * 0.1, cx, cy, R);
      body.addColorStop(0, '#0d3b33'); body.addColorStop(1, '#020a09');
      ctx.fillStyle = body; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      const rot = t * 0.05, tilt = 0.35;
      const proj = (lat: number, lon: number) => {
        const x = Math.cos(lat) * Math.sin(lon + rot), y0 = Math.sin(lat), z0 = Math.cos(lat) * Math.cos(lon + rot);
        const y = y0 * Math.cos(tilt) - z0 * Math.sin(tilt), z = y0 * Math.sin(tilt) + z0 * Math.cos(tilt);
        return { x: cx + x * R, y: cy - y * R, z };
      };
      for (const [la, lo] of pts) {
        const p = proj(la, lo);
        if (p.z <= 0) continue;
        ctx.fillStyle = `rgba(245,240,228,${0.08 + p.z * 0.35})`;
        ctx.fillRect(p.x, p.y, 1.4, 1.4);
      }
      const spotPos = SPOTS.map(([, la, lo]) => proj(la, lo - rot + 0.3 + Math.sin(t * 0.03) * 0.1));
      for (const a of arcs) {
        const p1 = spotPos[a.a], p2 = spotPos[a.b];
        if (p1.z <= 0 || p2.z <= 0) continue;
        const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2 - Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.45;
        ctx.strokeStyle = 'rgba(255,117,0,0.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.quadraticCurveTo(mx, my, p2.x, p2.y); ctx.stroke();
        const k = (t * 0.25 + a.off) % 1;
        const qx = (1 - k) ** 2 * p1.x + 2 * (1 - k) * k * mx + k * k * p2.x, qy = (1 - k) ** 2 * p1.y + 2 * (1 - k) * k * my + k * k * p2.y;
        ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.arc(qx, qy, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.font = '500 10px "JetBrains Mono", monospace';
      SPOTS.forEach(([name], i) => {
        const p = spotPos[i];
        if (p.z <= 0.15 || p.x > W - 20) return;
        ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
        const w = ctx.measureText(name).width + 12;
        ctx.fillStyle = 'rgba(4,17,15,0.85)'; ctx.strokeStyle = 'rgba(245,240,228,0.35)';
        ctx.fillRect(p.x + 8, p.y - 18, w, 16); ctx.strokeRect(p.x + 8, p.y - 18, w, 16);
        ctx.fillStyle = PAPER; ctx.fillText(name, p.x + 14, p.y - 7);
      });
      if (!still) raf = requestAnimationFrame(draw);
    };
    size();
    const ro = new ResizeObserver(() => { size(); if (still) draw(performance.now()); });
    ro.observe(cv);
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  return <canvas ref={ref} className="absolute inset-0 w-full h-full" aria-hidden="true" />;
}

function Placeholder({ label, className = '', dark = false }: { label: string; className?: string; dark?: boolean }) {
  return (
    <div className={`relative overflow-hidden flex items-end p-3 ${dark ? 'bg-white/5 border-white/15 text-white/60' : 'bg-primary/5 border-primary/15 text-primary/60'} border ${className}`}
      style={{ backgroundImage: `repeating-linear-gradient(135deg, ${dark ? 'rgba(255,255,255,0.05)' : 'rgba(8,46,41,0.05)'} 0 1px, transparent 1px 12px)` }}>
      <span className="font-code text-[11px] tracking-wider uppercase">Image placeholder: {label}</span>
    </div>
  );
}

/* ---------------- Word reveal ---------------- */
function Word({ children, p, i, n }: { children: string; p: MotionValue<number>; i: number; n: number }) {
  const o = useTransform(p, [i / n, (i + 1) / n], [0.18, 1]);
  return <motion.span style={{ opacity: o }}>{children} </motion.span>;
}
function RevealText({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });
  const words = text.split(' ');
  return <p ref={ref} className={className}>{words.map((w, i) => <Word key={i} p={scrollYProgress} i={i} n={words.length}>{w}</Word>)}</p>;
}

function Counter({ to, suffix = '', decimals = 0 }: { to: number; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-15% 0px' });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduceMotion()) { setV(to); return; }
    const s = performance.now(); let raf = 0;
    const tick = (now: number) => { const k = Math.min(1, (now - s) / 1600); setV(to * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to]);
  return <span ref={ref}>{v.toLocaleString('en-US', { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}{suffix}</span>;
}

function TwoTone({ grey, dark, className = '', light = false }: { grey: string; dark: string; className?: string; light?: boolean }) {
  return (
    <h2 className={`font-display font-semibold uppercase leading-[0.95] tracking-tight ${className}`}>
      <motion.span initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: 0.7 }} className={`block ${light ? 'text-white/35' : 'text-primary/35'}`}>{grey}</motion.span>
      <motion.span initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: 0.7, delay: 0.12 }} className={`block ${light ? 'text-white' : 'text-primary'}`}>{dark}<span className="text-accent">.</span></motion.span>
    </h2>
  );
}

/* ---------------- Retrofit scene ---------------- */
function RetrofitScene() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [prog, setProg] = useState(0);
  useEffect(() => p.on('change', setProg), [p]);
  const textX = useTransform(p, [0, 1], ['30%', '-75%']);
  const panelsY = useTransform(p, [0.35, 0.55], [-260, 0]);
  const panelsO = useTransform(p, [0.35, 0.45], [0, 1]);
  const heatO = useTransform(p, [0.5, 0.8], [1, 0]);
  const unitX = useTransform(p, [0.15, 0.3], [0, 140]);
  const unitNewX = useTransform(p, [0.2, 0.35], [-140, 0]);
  const rows = 6, cols = 6;
  const kwh = Math.round(Math.min(1, prog / 0.85) * 1840);
  return (
    <section ref={ref} className="relative" style={{ height: reduceMotion() ? 'auto' : '320vh' }}>
      <div className="sticky top-0 h-screen overflow-hidden" style={{ background: PAPER }}>
        <p className="absolute left-6 top-24 font-code text-xs tracking-[0.2em] text-primary/70 z-10">{String(kwh).padStart(4, '0')} KWH SAVED / MONTH</p>
        <p className="absolute right-6 top-24 font-code text-xs tracking-[0.2em] text-primary/50 z-10 hidden sm:block">{prog < 0.3 ? 'STEP 1: HVAC CONTROLS' : prog < 0.55 ? 'STEP 2: ROOFTOP SOLAR' : prog < 0.85 ? 'STEP 3: LED + SEALING' : 'VERIFIED'}</p>
        <motion.div style={{ x: textX }} className="absolute top-[16%] whitespace-nowrap font-display font-semibold uppercase text-[22vw] leading-none text-primary/[0.07] select-none">Our services</motion.div>
        <div className="absolute inset-x-0 bottom-0 h-[30%]" style={{ background: NIGHT }} />
        <div className="absolute left-1/2 bottom-[30%] -translate-x-1/2 w-[min(70vw,300px)]">
          <motion.div style={{ opacity: heatO }} className="absolute -top-28 left-0 right-0 flex justify-around">
            {[0, 1, 2, 3].map((k) => (
              <svg key={k} width="20" height="90" viewBox="0 0 20 90" className="animate-pulse"><path d="M10 88 C2 70 18 60 10 44 C2 28 18 18 10 2" stroke={ACCENT} strokeWidth="2" fill="none" opacity="0.8" /></svg>
            ))}
          </motion.div>
          <motion.div style={{ y: panelsY, opacity: panelsO }} className="absolute -top-8 left-[8%] right-[30%] h-6 flex gap-1">
            {Array.from({ length: 6 }, (_, i) => <div key={i} className="flex-1 -skew-x-12 border border-primary" style={{ background: 'repeating-linear-gradient(90deg,#0d3b33 0 6px,#155449 6px 7px)' }} />)}
          </motion.div>
          <div className="absolute -top-14 right-[6%] w-24 h-14 overflow-hidden">
            <motion.div style={{ x: unitX }} className="absolute inset-0 border-2 border-primary bg-[#c9c2b0] flex items-center justify-center font-code text-[9px] text-primary">OLD RTU</motion.div>
            <motion.div style={{ x: unitNewX }} className="absolute inset-0 border-2 border-primary bg-white flex items-center justify-center font-code text-[9px] text-primary">NEW RTU</motion.div>
          </div>
          <div className="relative border-[3px] border-primary bg-white grid gap-2 p-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
            {Array.from({ length: rows * cols }, (_, i) => {
              const fixed = (i / (rows * cols)) < (prog - 0.55) / 0.3;
              return <div key={i} className="aspect-[4/5] border border-primary/60 transition-colors duration-300" style={{ background: fixed ? '#d9e7df' : (i * 7) % 5 < 3 ? ACCENT : '#ffd2a8' }} />;
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

const SERVICES = [
  { icon: Gauge, title: 'Energy diagnosis', text: "Your building's yearly loss from the city's benchmarking data or your bills, compared with similar buildings nearby." },
  { icon: BadgePercent, title: 'Rebate stacking', text: 'Every ComEd and Peoples Gas incentive, plus C-PACE financing for larger projects, in one plan.' },
  { icon: HardHat, title: 'Contractor matching', text: 'Each fix goes to a contractor in that trade, with City of Chicago license and insurance checked first.' },
  { icon: FileSignature, title: 'Shared-savings agreements', text: 'No savings, no fee: 20 to 30% of verified savings for 36 months, with a yearly cap.' },
  { icon: LineChart, title: 'Measurement and verification', text: '12 months of bills against a weather-adjusted baseline, so every dollar saved is proven.' },
  { icon: Store, title: 'Small business and home', text: 'A free estimate from your bills, the free programs to claim first, and a maintenance plan.' },
];

function ServicesRail() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, [0.1, 0.95], ['0%', '-55%']);
  return (
    <section ref={ref} className="relative text-white" style={{ background: NIGHT, height: reduceMotion() ? 'auto' : '240vh' }}>
      <div className="sticky top-0 h-screen overflow-hidden flex flex-col justify-center gap-12">
        <div className="max-w-7xl mx-auto w-full px-6 grid md:grid-cols-2 gap-8 items-end">
          <TwoTone light grey="Everything your building needs" dark="Under one partner" className="text-4xl md:text-6xl" />
          <div className="text-white/70 space-y-4 max-w-md">
            <p>From the first estimate to the last verified bill, Civic connects the steps owners usually manage alone.</p>
            <Link to="/platform" className="inline-flex px-5 py-2.5 rounded-full border border-white/30 font-code text-xs tracking-widest hover:bg-white hover:text-primary transition-colors">OUR SERVICES</Link>
          </div>
        </div>
        <motion.div style={{ x: reduceMotion() ? 0 : x }} className="flex gap-0 pl-6 w-max">
          {SERVICES.map((s, i) => (
            <div key={s.title} className="w-[78vw] sm:w-[380px] shrink-0 border-l border-white/15 px-8 py-6">
              <s.icon className="w-12 h-12 text-accent" strokeWidth={1.4} strokeDasharray="1 2.5" strokeLinecap="round" />
              <p className="font-code text-xs text-white/40 mt-6">{String(i + 1).padStart(2, '0')}</p>
              <h3 className="font-display font-semibold uppercase text-2xl mt-2 leading-tight">{s.title}</h3>
              <p className="text-white/65 mt-3 text-sm leading-relaxed">{s.text}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function Accountability() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.6', 'end 0.4'] });
  const top = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  const items = [
    { icon: Activity, h: 'Savings tracking', t: 'Monthly bills compared with your baseline, so you see savings as they arrive, not a year later.' },
    { icon: ShieldCheck, h: 'Rebates handled', t: 'We prepare the ComEd and Peoples Gas paperwork with your contractor so you capture the full incentive.' },
    { icon: HardHat, h: 'Licensed contractors', t: 'Every introduction is checked against the City of Chicago license lookup, with insurance and references.' },
  ];
  return (
    <section ref={ref} className="relative" style={{ background: PAPER }}>
      <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-[1fr_180px_1fr] gap-10 py-24">
        <div className="md:sticky md:top-28 h-fit space-y-8">
          <TwoTone grey="Accountability" dark="At every step" className="text-4xl md:text-6xl" />
          <p className="text-primary/70 max-w-sm">One partner from diagnosis to verified savings, so nothing falls between the utility, the contractor and your property manager.</p>
        </div>
        <div className="relative hidden md:block min-h-[900px]">
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-24 rounded-sm" style={{ background: NIGHT }}>
            <div className="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-white/20" />
            <motion.div style={{ top }} className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-16 rounded-full" >
              <div className="w-full h-full rounded-full" style={{ background: `linear-gradient(${ACCENT}, #ffb36b)`, boxShadow: `0 0 30px ${ACCENT}` }} />
            </motion.div>
          </div>
        </div>
        <div className="space-y-16 md:pt-40">
          {items.map((it) => (
            <motion.div key={it.h} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-15%' }} transition={{ duration: 0.6 }} className="border-b border-primary/15 pb-10">
              <it.icon className="w-9 h-9 text-primary" strokeWidth={1.4} strokeDasharray="1 2.5" strokeLinecap="round" />
              <h3 className="font-display font-semibold uppercase text-2xl mt-4">{it.h}</h3>
              <p className="text-primary/70 mt-2">{it.t}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function WhyUs() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const bgY = useTransform(scrollYProgress, [0, 1], ['-10%', '10%']);
  const feats = [
    { icon: Users, h: 'One point of contact', t: 'No more chasing the utility, the contractor and the rebate desk. One team runs it.' },
    { icon: Eye, h: 'Full energy visibility', t: 'Every building, every year of city data, and your own bills in one place.' },
    { icon: Scale, h: 'Benchmarking made useful', t: "Your annual Chicago benchmarking report turned into a plan, not just a filing." },
    { icon: BadgePercent, h: 'Paid from savings', t: 'No savings, no fee. Our share comes from verified results only.' },
    { icon: Zap, h: 'Fast follow-through', t: 'Quotes requested the day you pick a fix, with progress you can see.' },
  ];
  return (
    <section ref={ref} className="relative overflow-hidden text-white py-28" style={{ background: INK }}>
      <motion.div style={{ y: bgY, backgroundImage: 'linear-gradient(rgba(245,240,228,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(245,240,228,0.07) 1px, transparent 1px)', backgroundSize: '56px 56px, 56px 56px' }} className="absolute -inset-[15%]" />
      <div aria-hidden="true" className="hidden lg:grid absolute left-1/2 top-[58%] -translate-x-1/2 -translate-y-1/2 w-52 h-[26rem] border-2 border-white/30 bg-white/5 grid-cols-4 gap-1.5 p-3">
        {Array.from({ length: 40 }, (_, i) => <div key={i} className="bg-accent/70 animate-pulse" style={{ animationDelay: `${(i * 137) % 2000}ms` }} />)}
      </div>
      <div className="relative max-w-6xl mx-auto px-6">
        <TwoTone light grey="Energy work that works" dark="As hard as you do" className="text-4xl md:text-6xl text-center mb-16" />
        <div className="grid lg:grid-cols-2 lg:gap-x-[24rem] gap-y-14">
          {feats.map((f, i) => (
            <motion.div key={f.h} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: 0.6, delay: (i % 2) * 0.1 }}
              className={`max-w-xs ${i % 2 === 0 ? 'lg:text-right lg:ml-auto' : ''} ${i === 4 ? 'lg:col-span-2 lg:mx-auto lg:text-center' : ''}`}>
              <f.icon className={`w-9 h-9 text-accent ${i % 2 === 0 && i !== 4 ? 'lg:ml-auto' : ''} ${i === 4 ? 'lg:mx-auto' : ''}`} strokeWidth={1.4} strokeDasharray="1 2.5" strokeLinecap="round" />
              <h3 className="font-display font-semibold uppercase text-xl mt-3">{f.h}</h3>
              <p className="text-white/70 mt-2 text-sm">{f.t}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

const FAQS = [
  ['What does Civic Energy do?', 'We find where a Chicago building wastes energy, build a plan with every ComEd and Peoples Gas rebate, match a licensed contractor to each fix, and verify the savings on your bills.'],
  ['Where does the building data come from?', 'The City of Chicago Energy Benchmarking dataset: 3,852 buildings and 28,329 yearly reports from 2014 to 2023. Buildings not in it can use their own bills.'],
  ['How do you get paid?', 'For large buildings, 20 to 30% of verified savings for 36 months, with a yearly cap. If there are no verified savings, there is no fee.'],
  ['Do I have to use your contractors?', 'No. You can choose any contractor. We check the City of Chicago license and insurance of every contractor we introduce.'],
  ['What rebates can I get?', 'Most projects qualify for ComEd and Peoples Gas incentives. Larger projects can use C-PACE financing. Federal 179D no longer applies to projects starting after June 30, 2026.'],
  ['My building is under 50,000 sq ft. Can you help?', 'Yes. Use the small business and home estimator, claim the free utility assessments first, and we match contractors for the rest.'],
  ['How are savings verified?', 'We compare 12 months of utility bills after the work with a weather-adjusted baseline agreed before any work starts.'],
  ['How do I start?', 'Search your building on this page for a free estimate, or email zecco@civic-energy.com.'],
];

/* ---------------- Page ---------------- */
export function HomePage({ onSelect }: { onSelect?: (b: BenchmarkingData) => void }) {
  const [loaded, setLoaded] = useState(() => {
    try { return reduceMotion() || sessionStorage.getItem('civic-loaded') === '1'; } catch { return true; }
  });
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BenchmarkingData[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [open, setOpen] = useState<number | null>(0);

  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroP } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroO = useTransform(heroP, [0, 0.7], [1, 0]);
  const heroY = useTransform(heroP, [0, 1], [0, 120]);

  const run = async (q: string) => {
    if (q.trim().length < 3) return;
    setQuery(q); setSearching(true); setSearched(true);
    setResults(await searchBuilding(q));
    setSearching(false);
  };
  const submit = (e: FormEvent) => { e.preventDefault(); run(query); };

  return (
    <div className="-mt-16 bg-bg text-primary">
      {!loaded && <Preloader onDone={() => { setLoaded(true); try { sessionStorage.setItem('civic-loaded', '1'); } catch {} }} />}
      <Cursor />

      {/* Hero */}
      <section ref={heroRef} className="relative min-h-screen overflow-hidden text-white" style={{ background: NIGHT }}>
        <GridGlobe />
        <motion.div style={{ opacity: heroO, y: heroY }} className="relative z-10 max-w-7xl mx-auto px-6 pt-36 pb-24 min-h-screen flex flex-col justify-center">
          <motion.p initial={{ opacity: 0, filter: 'blur(8px)' }} animate={loaded ? { opacity: 1, filter: 'blur(0px)' } : {}} transition={{ duration: 0.8 }} className="font-code text-xs tracking-[0.25em] text-accent">ONE ACCOUNTABLE PARTNER</motion.p>
          <h1 className="font-display font-semibold uppercase text-5xl sm:text-6xl lg:text-[5.5rem] leading-[0.92] tracking-tight mt-5 max-w-3xl">
            {['Every kilowatt', 'accounted', 'for'].map((line, i) => (
              <motion.span key={line} className="block" initial={{ opacity: 0, y: 40, filter: 'blur(10px)' }} animate={loaded ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}} transition={{ duration: 0.9, delay: 0.15 + i * 0.12 }}>{line}{i === 2 && <span className="text-accent">.</span>}</motion.span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={loaded ? { opacity: 1 } : {}} transition={{ delay: 0.6 }} className="text-white/70 max-w-md mt-6">
            Energy diagnosis, rebates, contractors and verified savings for Chicago buildings, under one team that is paid only when it works.
          </motion.p>
          <motion.form onSubmit={submit} initial={{ opacity: 0, y: 20 }} animate={loaded ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.75 }} className="mt-8 max-w-lg flex items-center gap-2 bg-white/10 border border-white/20 rounded-full p-1.5 pl-5 backdrop-blur">
            <Search className="w-5 h-5 text-white/60 shrink-0" />
            <label htmlFor="hero-q" className="sr-only">Chicago building name or address</label>
            <input id="hero-q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a Chicago building or address" className="flex-1 min-w-0 bg-transparent text-base text-white placeholder-white/45 outline-none py-2" />
            <button type="submit" className="bg-accent hover:bg-accent-dark text-white rounded-full px-5 py-2.5 font-medium text-sm min-h-[44px]">Analyze</button>
          </motion.form>
          <motion.div initial={{ opacity: 0 }} animate={loaded ? { opacity: 1 } : {}} transition={{ delay: 0.9 }} className="flex flex-wrap gap-3 mt-5">
            <Link to="/contact" className="bg-white text-primary rounded-full px-6 py-3 font-code text-xs tracking-widest hover:bg-accent hover:text-white transition-colors min-h-[44px] inline-flex items-center">TALK WITH US</Link>
            <Link to="/small-business" className="border border-white/30 rounded-full px-6 py-3 font-code text-xs tracking-widest hover:bg-white/10 min-h-[44px] inline-flex items-center">SMALL BUSINESS &amp; HOME</Link>
            <span className="font-code text-[11px] text-white/45 self-center">Try: {['Willis Tower', 'Franklin Center'].map((s) => <button key={s} type="button" onClick={() => run(s)} className="underline mr-2 hover:text-white">{s}</button>)}</span>
          </motion.div>
          {searched && (
            <div className="mt-5 max-w-lg bg-white text-primary rounded-2xl overflow-hidden shadow-xl">
              {searching ? (
                <p className="p-6 flex items-center gap-3 text-primary/70"><Loader2 className="w-5 h-5 animate-spin" /> Pulling Chicago benchmarking data...</p>
              ) : results.length ? (
                <ul className="max-h-72 overflow-y-auto divide-y divide-black/5">
                  {results.map((b, i) => (
                    <li key={b.row_id || b.id || i}>
                      <button onClick={() => onSelect?.(b)} className="w-full text-left p-4 hover:bg-black/5 flex items-center gap-3">
                        <Building2 className="w-5 h-5 text-primary/50 shrink-0" />
                        <span className="min-w-0"><span className="block font-medium truncate">{b.property_name || b.address}</span><span className="block text-xs text-primary/60 truncate">{b.address} · {b.primary_property_type}</span></span>
                        <ArrowRight className="w-4 h-4 ml-auto text-primary/40 shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="p-6 text-primary/70">No benchmarked building found. <Link to="/small-business" className="underline">Estimate from your bills</Link> instead.</p>
              )}
            </div>
          )}
        </motion.div>
      </section>

      {/* Atmosphere transition */}
      <div aria-hidden="true" className="h-[70vh]" style={{ background: `linear-gradient(${NIGHT} 0%, ${INK} 30%, #1d5a4c 50%, #f7b27a 72%, ${PAPER} 100%)` }} />

      {/* Intro */}
      <section style={{ background: PAPER }} className="pb-28">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-12 items-start">
          <div className="space-y-10 md:sticky md:top-24">
            <Placeholder label="Chicago aerial, Loop at dusk" className="w-56 h-36 rounded" />
            <TwoTone grey="We find the waste" dark="We own the outcome" className="text-4xl md:text-6xl" />
          </div>
          <div className="space-y-8 md:pt-48">
            <RevealText className="text-2xl md:text-3xl leading-snug font-medium" text="With diagnosis, rebates, contractors and verification under one team, your building stops paying for waste in a way you can see: predictably, transparently, and without excuses." />
            <RevealText className="text-xl md:text-2xl leading-snug text-primary" text="That means no chasing the utility, the contractor and the rebate desk separately. One partner, accountable from the first estimate to the last verified bill." />
            <Link to="/about" className="inline-flex items-center gap-2 font-code text-xs tracking-widest border-b border-primary pb-1">LEARN MORE ABOUT US <ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section style={{ background: PAPER }} className="pb-28">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-12">
          <p className="font-code text-xs tracking-widest text-primary/60 md:pt-4">FROM A DECADE OF CITY DATA, CLARITY EMERGES</p>
          <div className="divide-y divide-primary/15 border-t border-primary/15">
            {[{ v: 3852, l: 'Chicago buildings analyzed' }, { v: 28329, l: 'Yearly energy reports in our data' }, { v: 10, s: ' yrs', l: 'Of benchmarking history, 2014 to 2023' }].map((s) => (
              <div key={s.l} className="py-8">
                <p className="font-display font-semibold text-6xl md:text-8xl tracking-tight leading-none"><Counter to={s.v} suffix={s.s} /></p>
                <p className="text-primary/70 mt-3">{s.l}</p>
              </div>
            ))}
            <p className="pt-4 text-xs text-primary/50">Source: City of Chicago Energy Benchmarking, data.cityofchicago.org</p>
          </div>
        </div>
      </section>

      <RetrofitScene />
      <ServicesRail />
      <Accountability />
      <WhyUs />

      {/* Pilot stories (placeholders, no invented testimonials) */}
      <section style={{ background: PAPER }} className="py-28">
        <div className="max-w-7xl mx-auto px-6">
          <TwoTone grey="Results from" dark="Our first pilots" className="text-4xl md:text-6xl mb-14" />
          {[1, 2, 3].map((n) => (
            <div key={n} className="grid md:grid-cols-[180px_1fr] gap-8 border-t border-primary/15 py-10">
              <div>
                <Placeholder label={`Pilot ${n} photo`} className="w-36 h-36 rounded" />
                <p className="font-display font-semibold uppercase text-sm mt-4">Pilot building {n}</p>
                <p className="text-xs text-primary/60 mt-1">Chicago, 2027</p>
              </div>
              <p className="text-xl md:text-2xl text-primary/40 leading-snug">Placeholder: this pilot's verified savings and the owner's own words will appear here after the first 12-month measurement period.</p>
            </div>
          ))}
        </div>
      </section>

      {/* Programs and data strip */}
      <section style={{ background: PAPER }} className="pb-28">
        <div className="max-w-7xl mx-auto px-6">
          <p className="font-code text-xs tracking-widest text-primary/60 mb-6">PUBLIC PROGRAMS AND DATA WE WORK WITH (NOT PARTNERS)</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border-l border-t border-primary/15">
            {['ComEd Energy Efficiency', 'Peoples Gas Efficiency', 'Chicago Data Portal', 'ENERGY STAR Portfolio Manager', 'Chicago PACE', 'Cook County C-PACE', 'Elevate', 'Chicago Bungalow Association', 'City license lookup', 'NREL ComStock'].map((n) => (
              <div key={n} className="h-28 border-r border-b border-primary/15 flex items-center justify-center p-4 text-center font-display font-semibold uppercase text-[13px] text-primary/50 hover:bg-primary hover:text-white transition-colors">{n}</div>
            ))}
          </div>
        </div>
      </section>

      {/* Insights */}
      <section className="relative text-white py-28 overflow-hidden" style={{ background: NIGHT }}>
        <div aria-hidden="true" className="absolute -top-1/2 left-1/2 -translate-x-1/2 w-[140%] aspect-square rounded-full" style={{ background: `radial-gradient(closest-side, rgba(255,117,0,0.35), transparent 70%)` }} />
        <div className="relative max-w-7xl mx-auto px-6">
          <TwoTone light grey="What's moving" dark="In Chicago energy" className="text-4xl md:text-6xl mb-14" />
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { cat: 'Insight', title: 'How your building is losing money without you knowing', href: 'https://medium.com/@zecci77/here-is-a-cleaner-medium-style-version-of-your-article-with-a-more-professional-tone-and-no-792fc8751c26' },
              { cat: 'Company', title: 'Built for Chicago, built for its people', href: 'https://medium.com/@zecci77/why-we-named-it-civic-energy-built-for-chicago-built-for-its-people-a21c27b929c9' },
              { cat: 'Coming soon', title: 'Benchmarking due June 1: what to prepare', href: '' },
            ].map((a) => {
              const inner = (
                <>
                  <Placeholder dark label={a.title} className="aspect-[16/10] rounded-xl" />
                  <p className="font-code text-[11px] tracking-widest text-accent mt-4 uppercase">{a.cat}</p>
                  <h3 className="text-xl font-medium mt-2 group-hover:underline">{a.title}</h3>
                </>
              );
              return a.href ? <a key={a.title} href={a.href} target="_blank" rel="noopener noreferrer" className="group block">{inner}</a> : <div key={a.title} className="opacity-60">{inner}</div>;
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section style={{ background: PAPER }} className="py-28">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-[1fr_2fr_1fr] gap-10">
          <div>
            <h2 className="font-display font-semibold text-6xl tracking-tight">F.A.Q</h2>
            <p className="text-primary/60 mt-3 text-sm">Straight answers, so you can decide with confidence.</p>
          </div>
          <div className="border-t border-primary/15">
            {FAQS.map(([q, a], i) => (
              <div key={q} className="border-b border-primary/15">
                <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="w-full flex items-center gap-6 py-5 text-left min-h-[44px]">
                  <span className="font-code text-xs text-primary/50">{String(i + 1).padStart(2, '0')}</span>
                  <span className="flex-1 font-medium">{q}</span>
                  {open === i ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </button>
                <motion.div initial={false} animate={{ height: open === i ? 'auto' : 0, opacity: open === i ? 1 : 0 }} className="overflow-hidden">
                  <p className="pb-6 pl-12 text-primary/70">{a}</p>
                </motion.div>
              </div>
            ))}
          </div>
          <div className="text-sm">
            <p className="text-primary/70">Still have questions? Our team is here to help.</p>
            <p className="font-code text-xs tracking-widest mt-4">EMAIL US</p>
            <a href="mailto:zecco@civic-energy.com" className="underline">zecco@civic-energy.com</a>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden text-white py-32" style={{ background: NIGHT }}>
        <svg aria-hidden="true" className="absolute inset-0 w-full h-full opacity-20" preserveAspectRatio="none" viewBox="0 0 100 100">
          {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M ${-20 + i * 10} 100 Q 50 ${20 + i * 2} ${120 - i * 10} 100`} stroke={ACCENT} strokeWidth="0.15" fill="none" />)}
        </svg>
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <h2 className="font-display font-semibold uppercase text-4xl md:text-7xl leading-[0.95] tracking-tight">Ready to stop paying for waste<span className="text-accent">?</span></h2>
          <div className="flex flex-wrap justify-center gap-3 mt-10">
            <Link to="/contact" className="bg-accent hover:bg-accent-dark rounded-full px-8 py-4 font-code text-xs tracking-widest min-h-[44px] inline-flex items-center">WORK WITH US</Link>
            <button type="button" onClick={() => { window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => document.getElementById('hero-q')?.focus(), 600); }} className="border border-white/30 rounded-full px-8 py-4 font-code text-xs tracking-widest hover:bg-white/10 min-h-[44px] inline-flex items-center">FIND MY BUILDING</button>
          </div>
        </div>
      </section>
    </div>
  );
}
