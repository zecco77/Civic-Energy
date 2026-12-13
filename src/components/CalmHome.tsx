import { useEffect, useMemo, useRef, useState, FormEvent } from 'react';
import { WindrowHero, W_INK } from './WindrowHero';
import { BuildingDashboard } from './BuildingDashboard';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, useInView, useMotionValueEvent, useMotionTemplate } from 'motion/react';
import { Search, MapPin, ArrowRight, ShieldCheck, Gauge, Zap, Lock, TrendingUp, Building2, Loader2, CheckCircle2, Play } from '../icons';
import { Stamp } from '../icons';
import { searchBuilding, BenchmarkingData } from '../services/chicagoData';
import { loadBenchmarking, latestPerBuilding } from '../services/localBenchmarking';
import { calculateFinancials, formatCurrency } from '../services/financials';
import { Logo } from './Logo';
import { Footer } from './Footer';
import { HomeSections } from './HomeSections';

// Calm, scroll-driven home page for Civic Energy.
// HERO_IMAGE: set to the path of your generated main image (e.g. './hero.jpg') to replace the illustration.

const ROOM_IMAGE = './room.jpg';
const FOOTER_IMAGE = './footer.jpg';

const BG = '#F6F5EC';
const INK = '#082E29';
const SAGE = '#C9D1BC';
const ACCENT = '#FF7500';
const reduce = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Preloader: big counter ---------- */
function Preloader({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0);
  const [out, setOut] = useState(false);
  useEffect(() => {
    const s = performance.now(); let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - s) / 1400);
      setN(Math.round(100 * (1 - (1 - k) ** 2)));
      if (k < 1) raf = requestAnimationFrame(tick); else { setOut(true); setTimeout(onDone, 600); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className={`fixed inset-0 z-[200] transition-opacity duration-500 ${out ? 'opacity-0 pointer-events-none' : ''}`} style={{ background: BG }}>
      <p className="absolute left-5 bottom-2 font-geist text-[22vw] md:text-[12vw] leading-none tracking-tight" style={{ color: SAGE }}>{n}</p>
      <span className="absolute right-6 bottom-6 w-3 h-3" style={{ background: INK, opacity: (n % 20) / 20 + 0.3 }} />
    </div>
  );
}

/* ---------- Stand-in illustration for the main image ---------- */
function HeroIllustration() {
  return (
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F3EFE3" /><stop offset="0.6" stopColor="#E9E1CD" /><stop offset="1" stopColor="#DCD3BB" /></linearGradient>
        <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C8CDBF" /><stop offset="1" stopColor="#9FB0A3" /></linearGradient>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7E9A4F" /><stop offset="1" stopColor="#4F6B2E" /></linearGradient>
        <filter id="haze"><feGaussianBlur stdDeviation="2.5" /></filter>
      </defs>
      <rect width="1600" height="1000" fill="url(#sky)" />
      <g fill="#CFC6AE" opacity="0.8" filter="url(#haze)">
        {[[880, 360, 46], [940, 300, 38], [990, 420, 52], [1050, 250, 44], [1110, 380, 40], [1160, 330, 36], [1210, 440, 54], [830, 460, 40], [1270, 470, 46], [780, 500, 36]].map(([x, y, w], i) => (
          <rect key={i} x={x} y={y} width={w} height={640 - y} />
        ))}
        <rect x="1066" y="200" width="3" height="52" /><rect x="1080" y="210" width="3" height="42" />
      </g>
      <rect y="620" width="1600" height="120" fill="url(#lake)" />
      <path d="M0 640 C 260 590 420 610 600 650 C 700 672 740 700 720 740 L0 760 Z" fill="url(#grass)" />
      <path d="M1600 650 C 1400 620 1260 640 1120 690 C 1060 712 1080 740 1120 760 L1600 770 Z" fill="url(#grass)" />
      <path d="M0 760 C 400 720 700 760 900 800 C 1100 840 1300 820 1600 790 L1600 1000 L0 1000 Z" fill="#5E7B37" />
      <path d="M0 860 C 300 830 600 870 800 900 C 1000 930 1300 910 1600 880 L1600 1000 L0 1000 Z" fill="#46622A" />
      {[[120, 610, 70], [210, 590, 90], [330, 620, 60], [1340, 620, 80], [1460, 600, 100], [1540, 640, 60], [60, 700, 110], [1500, 720, 120]].map(([x, y, r], i) => (
        <g key={i}><rect x={x - 4} y={y} width="8" height={r * 0.9} fill="#4A3B28" /><circle cx={x} cy={y} r={r * 0.55} fill={i % 2 ? '#6F8C3F' : '#577433'} /><circle cx={x - r * 0.25} cy={y + 8} r={r * 0.35} fill="#7F9C4C" /></g>
      ))}
      <g fill="#1F3A26">{[600, 640, 680, 720].map((x) => <rect key={x} x={x} y="742" width="34" height="12" rx="2" transform={`skewX(-20)`} opacity="0.85" />)}</g>
    </svg>
  );
}

/* ---------- Live dashboard (real Chicago data) ---------- */
function useShowcaseBuilding() {
  const [b, setB] = useState<BenchmarkingData | null>(null);
  const [list, setList] = useState<BenchmarkingData[]>([]);
  useEffect(() => {
    let alive = true;
    loadBenchmarking().then((rows) => {
      if (!alive) return;
      const all = latestPerBuilding(rows).filter((r) => r.site_eui_kbtu_sq_ft && r.property_name);
      const pick = all.find((r) => /willis tower/i.test(r.property_name || '')) || all[0];
      setB(pick || null);
      setList(all.filter((r) => r.primary_property_type === 'Office').slice(0, 7));
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  return { b, list };
}

/* The same dashboard owners get, rendered as a scaled preview with Willis Tower's real data. */
function DashboardMock() {
  /* The live dashboard, shrunk to fit. The visible card is sized to the dashboard's own
     proportions (1320 x 860) and centred in whatever space it is given, so it never shows
     empty side bands or a cut-off bottom edge. */
  const { b } = useShowcaseBuilding();
  const box = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0.5);
  const VW = 1320, VH = 720;
  useEffect(() => {
    const el = box.current; if (!el) return;
    const fit = () => setS(Math.min(el.clientWidth / VW, el.clientHeight / VH));
    const ro = new ResizeObserver(fit); ro.observe(el); fit();
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="w-full h-full relative">
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl bg-[#F6F5EC] shadow-[0_30px_80px_rgba(8,46,41,0.25)] border border-black/5" style={{ width: VW * s, height: VH * s }}>
        {b ? (
          <div className="absolute left-0 top-0" style={{ width: VW, transform: `scale(${s})`, transformOrigin: 'top left' }}>
            <BuildingDashboard building={b} onBack={() => {}} preview />
          </div>
        ) : <div className="absolute inset-0 grid place-items-center text-primary/40 text-sm">Loading Willis Tower...</div>}
        {/* the dashboard runs on below: fade it out instead of cutting it */}
        <div className="absolute inset-x-0 bottom-0 h-16 pointer-events-none" style={{ background: 'linear-gradient(180deg, rgba(246,245,236,0) 0%, #F6F5EC 90%)' }} />
      </div>
    </div>
  );
}

/* ---------- Pillars ---------- */
export const PILLARS = [
  {
    key: 'Diagnose', tag: 'See the loss', title: 'Find the waste before you spend a dollar',
    lead: "Your building's yearly loss from the City of Chicago's own benchmarking data, compared with similar buildings nearby, in seconds.",
    items: [['3,852 Chicago buildings', 'Every benchmarked building from 2014 to 2023, searchable by name, address, neighborhood or ZIP.'], ['Neighbour comparison', 'See how your energy use stacks up against similar buildings within a few blocks.'], ['No data? Use your bills', 'Small businesses and homes get an estimate from four numbers on their utility bills.']],
    links: ['Search', 'Small business'],
  },
  {
    key: 'Plan', tag: 'Stack every rebate', title: 'A plan ranked by payback, with the money attached',
    lead: 'Each fix comes with its cost range, its yearly savings and the ComEd, Peoples Gas or C-PACE support that applies.',
    items: [['Ranked actions', 'Lighting, HVAC, envelope and controls, ordered by payback for your building.'], ['Rebates stacked', 'Electric and gas incentives in one plan, so nothing is left on the table.'], ['Financing options', 'C-PACE repays larger projects through the property tax bill.']],
    links: ['Pricing', 'Agreement'],
  },
  {
    key: 'Fix', tag: 'From plan to installed', title: 'The right contractor for every fix',
    lead: 'Each action routes to a contractor in that trade, with license and insurance checked before any introduction.',
    items: [['Matched by trade', 'HVAC, lighting, envelope and auditors, chosen for the work you actually need.'], ['License checked', 'Every introduction verified in the City of Chicago license lookup.'], ['One quote request', 'Your building, the work and the budget sent in one message.']],
    links: ['Contractors', 'Request quote'],
  },
  {
    key: 'Verify', tag: 'Proof on the bill', title: 'Savings you can see, measured not promised',
    lead: '12 months of bills compared with a weather-adjusted baseline agreed before any work starts.',
    items: [['Agreed baseline', 'Fixed in writing before the first measure is installed.'], ['Monthly tracking', 'Savings show up as they arrive, not a year later.'], ['Paid from results', 'Our 20 to 30% share is billed only on verified savings.']],
    links: ['Agreement', 'FAQ'],
  },
];

export function PillarArt({ i, sub }: { i: number; sub: number }) {
  const box = 'rounded-xl border border-dashed border-primary/25 bg-white/70 p-4';
  if (i === 0) return (
    <div className={box}>
      <p className="text-xs text-primary/50 mb-3">Site energy use, kBtu per sq ft</p>
      {[['Your building', 92, true], ['Similar offices nearby', 71, false], ['Best in class', 48, false]].map(([l, v, me]) => (
        <div key={l as string} className="mb-3">
          <div className="flex justify-between text-xs mb-1"><span>{l}</span><span className="font-medium">{v as number}</span></div>
          <motion.div initial={{ width: 0 }} animate={{ width: `${(v as number) / 1.1}%` }} transition={{ duration: 0.8 }} className="h-2.5 rounded-full" style={{ background: me ? ACCENT : SAGE }} />
        </div>
      ))}
      <p className="text-[10px] text-primary/40 mt-2">Illustrative</p>
    </div>
  );
  if (i === 1) return (
    <div className={`${box} space-y-2`}>
      {[['LED retrofit', 'ComEd', '18 mo'], ['HVAC controls', 'ComEd', '36 mo'], ['Air sealing', 'Peoples Gas', '48 mo'], ['Boiler upgrade', 'Peoples Gas + C-PACE', '60 mo']].map(([a, r, p], k) => (
        <motion.div key={a} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.08 }} className={`flex items-center gap-3 rounded-lg border p-2.5 text-sm ${k <= sub ? 'border-primary/30 bg-white' : 'border-black/5 opacity-60'}`}>
          <span className={`w-4 h-4 rounded-full border-2 ${k <= sub ? 'bg-primary border-primary' : 'border-primary/30'}`} />
          <span className="flex-1">{a}</span><span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-700">{r}</span><span className="text-xs text-primary/50">{p}</span>
        </motion.div>
      ))}
    </div>
  );
  if (i === 2) return (
    <div className="grid grid-cols-2 gap-3">
      {['HVAC', 'Lighting', 'Envelope', 'Auditor'].map((t, k) => (
        <motion.div key={t} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.08 }} className={box}>
          <p className="text-xs text-primary/50">{t} contractor</p>
          <span className="block h-2.5 w-24 bg-primary/10 rounded mt-2" />
          <p className="flex items-center gap-1 text-xs mt-3 text-primary/70"><ShieldCheck className="w-3.5 h-3.5" /> License checked</p>
          <p className="text-xs mt-1" style={{ color: k <= sub ? ACCENT : 'rgba(8,46,41,0.4)' }}>{k <= sub ? 'Quote requested' : 'Waiting'}</p>
        </motion.div>
      ))}
    </div>
  );
  const base = [100, 98, 102, 97, 99, 101, 100, 99, 98, 100, 101, 99];
  const act = base.map((v, k) => (k < 3 ? v : v * (0.82 - k * 0.006)));
  const pts = (arr: number[]) => arr.map((v, k) => `${k * 30 + 10},${150 - (v - 60) * 2.2}`).join(' ');
  return (
    <div className={box}>
      <p className="text-xs text-primary/50 mb-2">Monthly energy use vs baseline</p>
      <svg viewBox="0 0 350 160" className="w-full">
        <polygon points={`${pts(base)} ${pts(act).split(' ').reverse().join(' ')}`} fill={ACCENT} opacity="0.15" />
        <polyline points={pts(base)} fill="none" stroke={SAGE} strokeWidth="2.5" strokeDasharray="5 4" />
        <motion.polyline initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2 }} points={pts(act)} fill="none" stroke={INK} strokeWidth="2.5" />
      </svg>
      <div className="flex gap-4 text-xs mt-1"><span className="text-primary/50">- - Baseline</span><span>Actual</span><span style={{ color: ACCENT }}>Verified savings</span></div>
      <p className="text-[10px] text-primary/40 mt-2">Illustrative</p>
    </div>
  );
}

function Pillars() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [pos, setPos] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (v) => setPos(Math.min(11.999, Math.max(0, v * 12))));
  const i = Math.floor(pos / 3), sub = Math.floor(pos % 3), within = (pos % 3) / 3;
  const P = PILLARS[i];
  return (
    <section ref={ref} id="pillars" style={{ height: reduce() ? 'auto' : '480vh', background: BG }}>
      <div className={`${reduce() ? '' : 'sticky top-16'} min-h-[calc(100vh-4rem)] max-w-7xl mx-auto px-6 py-10 flex flex-col`}>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-dashed border-primary/20 pb-6">
          <div className="flex flex-wrap gap-6">
            {PILLARS.map((p, k) => (
              <div key={p.key} className={`flex items-center gap-3 transition-opacity ${k === i ? '' : 'opacity-40'}`}>
                <span className="relative w-12 h-12 grid place-items-center font-geist-mono text-sm">
                  <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90"><circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="2 3" /><circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray={`${(k < i ? 1 : k === i ? (sub + within) / 3 : 0) * 138} 138`} /></svg>
                  {String(k + 1).padStart(2, '0')}
                </span>
                <span>
                  <span className="block text-sm">{p.key}</span>
                  {k === i && <span className="flex gap-1 mt-1">{[0, 1, 2].map((s) => <span key={s} className="w-6 h-0.5 bg-primary/20 overflow-hidden"><span className="block h-full bg-primary" style={{ width: `${s < sub ? 100 : s === sub ? within * 300 : 0}%` }} /></span>)}</span>}
                </span>
                {k === i && <span className="font-geist-mono text-xs text-primary/50">{sub + 1} / 3</span>}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1 bg-black/[0.04] rounded-lg p-1 text-sm">
            <span className="px-3 py-1.5 text-primary/60">Learn more</span>
            {P.links.map((l) => <span key={l} className="px-3 py-1.5 font-geist-mono text-xs uppercase tracking-wider">{l}</span>)}
          </div>
        </div>
        <div className="grid lg:grid-cols-2 gap-10 flex-1 pt-10">
          <motion.div key={P.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <Stamp name={['Radar', 'ClipboardList', 'Wrench', 'BadgeCheck'][i]} label={P.key} tone={i % 2 ? 'green' : 'orange'} width={120} className="mb-6" />
            <p className="font-geist-mono text-xs uppercase tracking-widest" style={{ color: ACCENT }}>{P.tag}</p>
            <h3 className="font-geist text-2xl md:text-3xl mt-3">{P.title}</h3>
            <p className="text-lg text-primary/60 mt-3 max-w-lg">{P.lead}</p>
            <div className="mt-8 border-t border-primary/10">
              {P.items.map(([h, t], s) => (
                <div key={h} className="border-b border-primary/10 py-4">
                  <p className={`flex gap-4 ${s === sub ? '' : 'text-primary/50'}`}><span className="font-geist-mono text-sm">{s + 1}</span><span className="font-medium">{h}</span></p>
                  <motion.p initial={false} animate={{ height: s === sub ? 'auto' : 0, opacity: s === sub ? 1 : 0 }} className="overflow-hidden pl-8 text-primary/60 text-sm"><span className="block pt-2">{t}</span></motion.p>
                </div>
              ))}
            </div>
          </motion.div>
          <div className="relative rounded-2xl p-6 md:p-10 flex items-center" style={{ backgroundImage: 'linear-gradient(rgba(8,46,41,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(8,46,41,0.06) 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
            <motion.div key={`${i}`} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }} className="w-full max-w-md mx-auto"><PillarArt i={i} sub={sub} /></motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Odometer ---------- */
export function Odometer({ value, suffix = '' }: { value: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-10%' });
  return (
    <span ref={ref} className="inline-flex items-start overflow-hidden leading-none h-[1em]" aria-label={value + suffix}>
      {value.split('').map((ch, k) => /\d/.test(ch) ? (
        <span key={k} className="relative block h-[1em] overflow-hidden" aria-hidden="true">
          <motion.span className="flex flex-col" initial={{ y: 0 }} animate={inView ? { y: `-${Number(ch)}em` } : {}} transition={{ duration: reduce() ? 0 : 1.4, delay: k * 0.06, ease: [0.2, 0.8, 0.2, 1] }}>
            {Array.from({ length: 10 }, (_, d) => <span key={d} className="block h-[1em] leading-none">{d}</span>)}
          </motion.span>
        </span>
      ) : <span key={k} aria-hidden="true">{ch}</span>)}
      <span aria-hidden="true">{suffix}</span>
    </span>
  );
}

/* ---------- Floor plan line drawing (drawn on scroll) ---------- */
function rng(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
function useFloorPlan() {
  return useMemo(() => {
    const r = rng(7);
    const walls: string[] = [], detail: string[] = [], fine: string[] = [];
    const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;
    // facade band with balcony ticks
    walls.push(box(0, 0, 1000, 760), box(40, 40, 920, 680));
    for (let x = 48; x < 952; x += 9) { fine.push(`M${x} 6v28`, `M${x} 726v28`); }
    for (let y = 48; y < 712; y += 9) { fine.push(`M6 ${y}h28`, `M966 ${y}h28`); }
    // atrium
    walls.push(box(360, 270, 280, 220), box(372, 282, 256, 196));
    detail.push(box(400, 310, 200, 140));
    for (let k = 0; k < 6; k++) detail.push(`M${420 + k * 32} 330v100`);
    // room ring
    const ring = (x0: number, y0: number, len: number, depth: number, horiz: boolean, doorSide: number) => {
      let pos = 0;
      while (pos < len - 40) {
        const w = Math.min(len - pos, 70 + Math.floor(r() * 70));
        const [x, y, ww, hh] = horiz ? [x0 + pos, y0, w, depth] : [x0, y0 + pos, depth, w];
        walls.push(box(x, y, ww, hh));
        // door arc on corridor side
        if (horiz) { const dy = doorSide > 0 ? y + hh : y; detail.push(`M${x + 12} ${dy}a20 20 0 0 ${doorSide > 0 ? 1 : 0} 20 ${doorSide * 20}`, `M${x + 12} ${dy}v${doorSide * 20}`); }
        else { const dx = doorSide > 0 ? x + ww : x; detail.push(`M${dx} ${y + 12}a20 20 0 0 ${doorSide > 0 ? 0 : 1} ${doorSide * 20} 20`, `M${dx} ${y + 12}h${doorSide * 20}`); }
        // furniture
        const cx = x + ww / 2, cy = y + hh / 2;
        if (r() > 0.45) detail.push(box(cx - 16, cy - 10, 32, 20));
        if (r() > 0.55) detail.push(`M${cx + 22} ${cy}a7 7 0 1 0 0.1 0`);
        if (r() > 0.6) detail.push(box(x + 8, y + 8, 14, 14));
        pos += w;
      }
    };
    ring(40, 40, 920, 150, true, 1);
    ring(40, 570, 920, 150, true, -1);
    ring(40, 190, 380, 180, false, 1);
    ring(780, 190, 380, 180, false, -1);
    // stairs in corners of the corridor
    [[240, 210], [700, 210], [240, 500], [700, 500]].forEach(([x, y]) => { detail.push(box(x, y, 60, 50)); for (let k = 1; k < 8; k++) fine.push(`M${x + k * 7.5} ${y}v50`); });
    return { walls, detail, fine };
  }, []);
}

/* Three Chicago buildings, from a two-flat to a high-rise, act out Civic's four steps on scroll:
   drawn in ink, waste shows as orange heat, a Civic fix is tagged, the waste stops and the bill shrinks. */
export function BuildingTrio() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const c = (v: number) => Math.min(1, Math.max(0, v));
  const draw = useTransform(scrollYProgress, (v) => c((v - 0.05) / 0.22));
  const heatO = useTransform(scrollYProgress, (v) => c((v - 0.24) / 0.05) * (1 - c((v - 0.46) / 0.05)));
  const tagO = useTransform(scrollYProgress, (v) => c((v - 0.32) / 0.06));
  const checkO = useTransform(scrollYProgress, (v) => c((v - 0.46) / 0.05));
  const stepIdx = useTransform(scrollYProgress, (v) => (v < 0.24 ? 0 : v < 0.32 ? 1 : v < 0.46 ? 2 : 3));
  const [step, setStep] = useState(0);
  useMotionValueEvent(stepIdx, 'change', (v) => setStep(v));
  const billW = [useTransform(scrollYProgress, (v) => 1 - 0.18 * c((v - 0.46) / 0.1)), useTransform(scrollYProgress, (v) => 1 - 0.24 * c((v - 0.48) / 0.1)), useTransform(scrollYProgress, (v) => 1 - 0.3 * c((v - 0.5) / 0.1))];

  const G = 440;
  const billPx = [useTransform(billW[0], (v) => v * 200), useTransform(billW[1], (v) => v * 240), useTransform(billW[2], (v) => v * 190)];
  const B = [
    { name: 'Two-flat', x: 120, w: 200, h: 150, floors: 2, cols: 3, fix: 'Air sealing + attic insulation', heat: 'roof' },
    { name: 'Condo building', x: 480, w: 240, h: 250, floors: 8, cols: 6, fix: 'Boiler controls + LED', heat: 'windows' },
    { name: 'Office tower', x: 860, w: 190, h: 360, floors: 16, cols: 5, fix: 'Building controls + chiller tune-up', heat: 'top' },
  ];
  const outline = (b: typeof B[number], i: number) => {
    const top = G - b.h, p: string[] = [];
    if (i === 0) { p.push(`M${b.x} ${G}V${top}H${b.x + b.w}V${G}`, `M${b.x - 8} ${top}H${b.x + b.w + 8}V${top - 12}H${b.x - 8}Z`, `M${b.x + 20} ${G}v-60h34v60`, `M${b.x + b.w - 70} ${top + 30}l-10 14v40l10 14h56l10-14v-40l-10-14z`); }
    else if (i === 1) { p.push(`M${b.x} ${G}V${top}H${b.x + b.w}V${G}`, `M${b.x - 6} ${top}H${b.x + b.w + 6}`, `M${b.x + b.w / 2 - 24} ${G}v-40h48v40`); }
    else { const s1 = top + 70, s2 = top + 30; p.push(`M${b.x} ${G}V${s1}H${b.x + 24}V${s2}H${b.x + 52}V${top}H${b.x + b.w - 52}V${s2}H${b.x + b.w - 24}V${s1}H${b.x + b.w}V${G}`, `M${b.x + b.w / 2 - 14} ${top}v-46M${b.x + b.w / 2 + 14} ${top}v-46`, `M${b.x + b.w / 2 - 30} ${G}v-36h60v36`); }
    return p;
  };
  const windows = (b: typeof B[number], i: number) => {
    const top = G - b.h, out: string[] = [];
    const y0 = top + (i === 2 ? 84 : 22), rows = i === 0 ? 2 : b.floors, fh = (G - 60 - y0) / rows;
    for (let r = 0; r < rows; r++) for (let k = 0; k < b.cols; k++) {
      const cw = (b.w - 30) / b.cols, x = b.x + 15 + k * cw + cw * 0.22, y = y0 + r * fh + fh * 0.2;
      if (i === 0 && k === b.cols - 1) continue;
      out.push(`M${x} ${y}h${cw * 0.56}v${fh * 0.55}h${-cw * 0.56}z`);
    }
    return out;
  };
  const heatPaths = (b: typeof B[number], i: number) => {
    const top = G - b.h, xs = [0.25, 0.5, 0.75].map((f) => b.x + b.w * f), out: string[] = [];
    if (b.heat === 'roof' || b.heat === 'top') for (const x of xs) out.push(`M${x} ${top - (i === 2 ? 52 : 16)}c-6 -10 6 -18 0 -28s6 -18 0 -28`);
    if (b.heat === 'windows') for (const [fx, fy] of [[0.2, 0.3], [0.62, 0.5], [0.4, 0.72]]) { const x = b.x + b.w * fx, y = top + b.h * fy; out.push(`M${x} ${y}c10 -6 18 6 28 0s18 6 28 0`); }
    if (i === 2) out.push(`M${b.x + b.w + 6} ${top + 120}c10 -6 18 6 28 0s18 6 28 0`);
    if (i === 0) out.push(`M${b.x - 4} ${G - 90}c-10 -6 -18 6 -28 0s-18 6 -28 0`);
    return out;
  };
  const STEPS = ['Draw', 'Diagnose', 'Plan and fix', 'Verify'];
  return (
    <div ref={ref} className="relative border-t border-primary/10 py-10">
      <div className="max-w-6xl mx-auto px-6 flex flex-wrap gap-2">
        {['Diagnose', 'Plan', 'Fix', 'Verify'].map((s, k) => (
          <span key={s} className={`px-3 py-1 rounded-full font-geist-mono text-[11px] uppercase tracking-widest border transition-colors duration-500 ${step >= [1, 2, 2, 3][k] ? 'bg-primary text-white border-primary' : 'border-primary/20 text-primary/50'}`}>{s}</span>
        ))}
        <span className="sr-only">Current step: {STEPS[step]}</span>
      </div>
      <svg viewBox="0 -80 1200 620" className="w-full max-w-6xl mx-auto block text-primary mt-4" role="img" aria-label="A two-flat, a condo building and an office tower: waste shows as heat, Civic tags a fix for each, the waste stops and each yearly bill gets smaller">
        <motion.path d={`M40 ${G}H1160`} stroke="currentColor" strokeWidth="1.4" fill="none" style={{ pathLength: reduce() ? 1 : draw }} />
        {B.map((b, i) => (
          <g key={b.name} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
            {outline(b, i).map((d, k) => <motion.path key={k} d={d} strokeWidth="1.6" style={{ pathLength: reduce() ? 1 : draw }} />)}
            {windows(b, i).map((d, k) => <motion.path key={`w${k}`} d={d} strokeWidth="0.9" strokeOpacity="0.6" style={{ pathLength: reduce() ? 1 : draw }} />)}
            {/* waste: orange heat */}
            <motion.g style={{ opacity: reduce() ? 0 : heatO }} stroke="#FF7500" strokeWidth="2" className="civic-heat">
              {heatPaths(b, i).map((d, k) => <path key={k} d={d} style={{ animationDelay: `${k * 0.25}s` }} />)}
            </motion.g>
            {/* the Civic fix, tagged */}
            <motion.g style={{ opacity: reduce() ? 1 : tagO }}>
              <path d={`M${b.x + b.w / 2} ${G - b.h - (i === 2 ? 60 : 24)}V${G - b.h - (i === 2 ? 92 : 62)}`} strokeDasharray="3 4" strokeWidth="1" />
              <rect x={b.x + b.w / 2 - (b.fix.length * 7.4 + 32) / 2} y={G - b.h - (i === 2 ? 122 : 92)} width={b.fix.length * 7.4 + 32} height="30" rx="15" fill="#F6F5EC" strokeWidth="1.2" />
              <text x={b.x + b.w / 2} y={G - b.h - (i === 2 ? 102 : 72)} textAnchor="middle" fontSize="13" fill="currentColor" stroke="none" className="font-geist">{b.fix}</text>
            </motion.g>
            {/* verified */}
            <motion.g style={{ opacity: reduce() ? 1 : checkO }}>
              <circle cx={b.x + b.w + 22} cy={G - b.h + 14} r="13" fill="#F6F5EC" stroke="#4F8A5B" strokeWidth="1.6" />
              <path d={`M${b.x + b.w + 15} ${G - b.h + 14}l5 5 9 -10`} stroke="#4F8A5B" strokeWidth="2" />
            </motion.g>
            {/* name and yearly bill */}
            <text x={b.x} y={G + 30} fontSize="12" letterSpacing="2" fill="currentColor" stroke="none" opacity="0.6" className="font-geist-mono">{b.name.toUpperCase()}</text>
            <text x={b.x} y={G + 58} fontSize="11" fill="currentColor" stroke="none" opacity="0.55" className="font-geist">Yearly energy bill</text>
            <rect x={b.x} y={G + 68} width={b.w} height="10" rx="5" fill="currentColor" stroke="none" opacity="0.08" />
            <motion.rect x={b.x} y={G + 68} width={reduce() ? b.w * 0.8 : billPx[i]} height="10" rx="5" fill="#FF7500" stroke="none" />
            <motion.text x={b.x} y={G + 96} fontSize="11" fill="#4F8A5B" stroke="none" style={{ opacity: reduce() ? 1 : checkO }} className="font-geist">Verified on the bill</motion.text>
          </g>
        ))}
      </svg>
      <p className="max-w-6xl mx-auto px-6 mt-2 text-xs text-primary/45">Illustration of how Civic works. Savings differ by building and are confirmed from your own utility bills.</p>
    </div>
  );
}

function Seal({ text, mark, id }: { text: string; mark: string; id: string }) {
  return (
    <svg viewBox="0 0 100 100" className="w-20 h-20 text-primary" aria-label={text}>
      <defs><path id={id} d="M50 50m-36 0a36 36 0 1 1 72 0a36 36 0 1 1 -72 0" /></defs>
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="1.5 2.5" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="0.8" />
      <g className={reduce() ? '' : 'animate-[spin_24s_linear_infinite] origin-center'} style={{ transformBox: 'fill-box' }}>
        <text fontSize="7.2" letterSpacing="1.4" fill="currentColor" className="font-geist-mono uppercase"><textPath href={`#${id}`}>{text}</textPath></text>
      </g>
      <text x="50" y="54" textAnchor="middle" fontSize="11" fill="currentColor" className="font-geist">{mark}</text>
    </svg>
  );
}

/* ---------- Headline that sharpens into place ---------- */
function Reveal({ children, className = '' }: { children: any; className?: string }) {
  return (
    <motion.div initial={{ opacity: 0.15, y: 40, filter: 'blur(6px)' }} whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }} viewport={{ once: true, margin: '-15%' }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} className={className}>
      {children}
    </motion.div>
  );
}

/* ---------- Night skyline for the ending ---------- */
function NightSkyline() {
  const b = useMemo(() => {
    const r = rng(42); const out: { x: number; w: number; h: number; ant?: number; step?: boolean; lit: [number, number, number][] }[] = [];
    let x = 0;
    while (x < 1600) {
      const w = 26 + Math.floor(r() * 46);
      const center = 1 - Math.abs(x - 820) / 900;
      let h = 60 + r() * 140 + center * 260;
      const o: any = { x, w, h, lit: [] };
      if (Math.abs(x - 620) < 30) { o.h = 470; o.w = 54; o.ant = 70; }
      if (Math.abs(x - 1080) < 30) { o.h = 520; o.w = 62; o.ant = 60; o.step = true; }
      for (let yy = 12; yy < o.h - 8; yy += 11) for (let xx = 5; xx < o.w - 5; xx += 8) if (r() > 0.72) o.lit.push([xx, yy, 0.35 + r() * 0.65]);
      out.push(o); x += w + 2 + Math.floor(r() * 6);
    }
    return out;
  }, []);
  const city = (
    <g>
      {b.map((o, k) => (
        <g key={k} transform={`translate(${o.x} ${600 - o.h})`}>
          {o.step ? <path d={`M0 ${o.h}V90h12V0h${o.w - 24}v60h12v${o.h - 60}Z`} fill="#0B1118" /> : <rect width={o.w} height={o.h} fill="#0B1118" />}
          {o.ant && <><rect x={o.w * 0.3} y={-o.ant} width="2" height={o.ant} fill="#0B1118" /><rect x={o.w * 0.65} y={-o.ant} width="2" height={o.ant} fill="#0B1118" /><circle cx={o.w * 0.3 + 1} cy={-o.ant} r="2" fill="#FF5A4E" className="animate-[civic-twinkle_2.4s_ease-in-out_infinite]" /></>}
          {o.lit.map(([lx, ly, a], j) => <rect key={j} x={lx} y={ly} width="4" height="5" fill="#F5D9A0" opacity={a} />)}
        </g>
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="aurora" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0E141C" /><stop offset="0.45" stopColor="#123329" /><stop offset="0.7" stopColor="#0E1A1E" /><stop offset="1" stopColor="#0A0F15" /></linearGradient>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <mask id="reflect"><rect y="600" width="1600" height="300" fill="url(#fade)" /></mask>
        <filter id="ripple"><feGaussianBlur stdDeviation="1.5 3" /></filter>
      </defs>
      <rect width="1600" height="900" fill="url(#aurora)" />
      {city}
      <rect y="600" width="1600" height="300" fill="#081016" />
      <g mask="url(#reflect)" filter="url(#ripple)" transform="translate(0 1200) scale(1 -1)">{city}</g>
    </svg>
  );
}

function Stars({ count = 140 }: { count?: number }) {
  const s = useMemo(() => { const r = rng(3); return Array.from({ length: count }, () => [r() * 100, r() * 70, r() * 1.6 + 0.4, r() * 4]); }, [count]);
  return <div className="absolute inset-0" aria-hidden="true">{s.map(([x, y, z, d], k) => <span key={k} className="absolute rounded-full bg-white animate-[civic-twinkle_3s_ease-in-out_infinite]" style={{ left: `${x}%`, top: `${y}%`, width: z, height: z, animationDelay: `${d}s` }} />)}</div>;
}

/* ---------- Ending: day to night, then footer ---------- */
function Ending() {
  return <Footer />;
}

/* ---------- Page ---------- */
export function CalmHome({ onSelect }: { onSelect?: (b: BenchmarkingData) => void }) {
  const [loaded, setLoaded] = useState(() => { try { return reduce() || sessionStorage.getItem('civic-calm') === '1'; } catch { return true; } });
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BenchmarkingData[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: heroRef, offset: ['start start', 'end end'] });
  // Long scroll, as in the reference: drift into the lakefront, pull back through the window,
  // the dashboard rises, then the whole scene settles into a card as the next section arrives.
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const ease = (v: number) => v * v * (3 - 2 * v);
  const sceneScale = useTransform(p, (v) => 1.14 - 0.14 * ease(clamp(v / 0.32)));
  const copyO = useTransform(p, (v) => Math.max(0, 1 - v / 0.12));
  const copyY = useTransform(p, [0, 0.12], [0, -50]);
  const copyBlur = useTransform(p, (v) => `blur(${clamp(v / 0.12) * 6}px)`);
  const roomO = useTransform(p, (v) => clamp((v - 0.32) / 0.18));
  const dashY = useTransform(p, [0, 0.4], ['18%', '0%']);
  const dashS = useTransform(p, [0, 0.4], [0.94, 1]);
  const dashO = useTransform(p, (v) => 0.6 + 0.4 * clamp(v / 0.2));
  const cardS = useTransform(p, (v) => 1 - 0.22 * ease(clamp((v - 0.82) / 0.18)));
  const cardR = useTransform(p, (v) => `${28 * clamp((v - 0.82) / 0.08)}px`);

  const run = async (q: string) => {
    if (q.trim().length < 3) return;
    setQuery(q); setBusy(true); setDone(true);
    setResults(await searchBuilding(q)); setBusy(false);
  };
  const submit = (e: FormEvent) => { e.preventDefault(); run(query); };

  const MARQUEE = ['City of Chicago Data Portal', 'ENERGY STAR Portfolio Manager', 'ComEd Energy Efficiency', 'Peoples Gas Efficiency', 'Chicago PACE', 'Cook County C-PACE', 'NREL ComStock', 'City license lookup'];

  return (
    <div className="-mt-16 text-primary" style={{ background: BG }}>
      {!loaded && <Preloader onDone={() => { setLoaded(true); try { sessionStorage.setItem('civic-calm', '1'); } catch {} }} />}

      {/* Hero: an engraved Chicago lakefront in blue ink. The turbine turns faster when you move the cursor. */}
      <section className="relative h-[100svh] min-h-[680px]">
        <WindrowHero
          search={
            <form onSubmit={submit} className="flex items-center gap-2.5 h-11 pl-4">
              <MapPin className="w-4 h-4 shrink-0 text-[#082E29]/45" />
              <label htmlFor="calm-q" className="sr-only">Chicago building name or address</label>
              <input id="calm-q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={typeof window !== 'undefined' && window.innerWidth < 640 ? 'Enter a Chicago address' : 'Enter a Chicago building address (e.g., Franklin Center)'} className="flex-1 min-w-0 bg-transparent outline-none text-[13.5px] text-[#082E29] placeholder:text-[#082E29]/45" />
              <button className={`h-full px-5 rounded-full text-[13.5px] font-medium shrink-0 transition-colors ${query.trim() ? 'text-white' : 'text-[#082E29]/55 bg-[#082E29]/[0.06] hover:bg-[#082E29]/[0.1]'}`} style={query.trim() ? { background: W_INK } : undefined}>Analyze</button>
            </form>
          }
          below={done && (
              <div className="bg-white text-[#082E29] rounded-2xl shadow-lg text-left overflow-hidden">
                {busy ? <p className="p-4 flex gap-2 items-center text-primary/60"><Loader2 className="w-4 h-4 animate-spin" /> Searching...</p> :
                  results.length ? <ul className="max-h-60 overflow-y-auto divide-y divide-black/5">{results.map((b, k) => (
                    <li key={b.id || k}><button onClick={() => onSelect?.(b)} className="w-full text-left p-3 hover:bg-black/5 flex items-center gap-3"><Building2 className="w-4 h-4 text-primary/40" /><span className="min-w-0"><span className="block truncate font-medium">{b.property_name || b.address}</span><span className="block truncate text-xs text-primary/50">{b.address}</span></span></button></li>
                  ))}</ul> : <p className="p-4 text-primary/60 text-sm">Not in the city data. <Link to="/small-business" className="underline">Estimate from your bills</Link>.</p>}
              </div>
            )}
        />
      </section>

      {/* Programme strip */}
      <section className="py-10 text-center border-y border-dashed border-primary/20">
            <p className="mt-8 font-geist-mono text-[11px] tracking-[0.2em] text-primary/50">WORKS WITH PUBLIC DATA AND PROGRAMS FROM</p>
            <div className="mt-4 max-w-3xl mx-auto overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_15%,#000_85%,transparent)]">
              <div className="flex gap-12 w-max animate-[civic-marquee_28s_linear_infinite]">
                {[...MARQUEE, ...MARQUEE].map((m, k) => <span key={k} className="font-geist text-base md:text-lg whitespace-nowrap text-primary/70">{m}</span>)}
              </div>
            </div>
      </section>

      {/* From the model to the real city: drift in, pull back through the window, the dashboard rises */}
      <section ref={heroRef} className="relative" style={{ height: reduce() ? 'auto' : '190vh' }}>
        <div className={`${reduce() ? 'relative' : 'sticky top-0'} h-screen`}>
        <motion.div style={reduce() ? {} : { scale: cardS, borderRadius: cardR }} className="absolute inset-0 overflow-hidden origin-[50%_30%] will-change-transform">
          <motion.div style={{ scale: reduce() ? 1 : sceneScale }} className="absolute inset-0 origin-[48%_12%]">
            <div className="absolute inset-0" style={{ background: 'radial-gradient(70% 60% at 12% 18%, rgba(201,209,188,0.95) 0%, rgba(201,209,188,0) 70%), radial-gradient(60% 55% at 88% 85%, rgba(255,160,90,0.38) 0%, rgba(255,160,90,0) 70%), radial-gradient(50% 45% at 70% 10%, rgba(255,200,150,0.30) 0%, rgba(255,200,150,0) 70%), linear-gradient(160deg, #EEF1E6 0%, #F6F5EC 50%, #FBEFE2 100%)' }} />
          </motion.div>
          {!reduce() && (
            <>
              <motion.div style={{ y: dashY, scale: dashS, opacity: dashO }} className="absolute left-1/2 top-[9%] -translate-x-1/2 w-[94vw] max-w-[1440px] h-[82vh]">
                <DashboardMock />
              </motion.div>
            </>
          )}
        </motion.div>
        </div>
      </section>
      {reduce() && <div className="max-w-[1440px] mx-auto px-6 h-[80vh] -mt-10"><DashboardMock /></div>}

      <HomeSections />

      <Ending />
    </div>
  );
}
