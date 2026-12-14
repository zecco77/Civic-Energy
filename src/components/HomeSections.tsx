import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Plus, Minus, Gauge, ShieldCheck, Building2, TrendingUp, Database, FileText, Landmark, Star, Zap, Flame, Coins, HardHat, Receipt, Check, Sparkles, Search, Loader2 } from '../icons';
import { PILLARS, PillarArt, BuildingTrio, Odometer } from './CalmHome';
import { TIERS, FAQS } from './PricingPage';
import { CITIES } from '../lib/cities';

/* Home page sections after the window, in a numbered, framed layout:
   a "[ 0n ] Label" marker band, a two-part chip, a word-by-word headline,
   then content inside a frame with hairline side rails. */

const INK = '#082E29';
const SAGE = '#C9D1BC';
const ACCENT = '#FF7500';
const reduce = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const RAIL = 'max-w-6xl mx-auto border-x border-primary/10';

export function Marker({ n, label }: { n: number; label: string }) {
  return (
    <div className="border-y border-primary/10">
      <div className={`${RAIL} py-12 md:py-16 flex items-center justify-center gap-4 font-geist-mono text-[11px] uppercase tracking-[0.22em]`}>
        <span className="text-primary/45">{label}</span>
      </div>
    </div>
  );
}

export function Chip({ a, b, dark = true }: { a: string; b: string; dark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 rounded-full p-1 pr-3.5 font-geist-mono text-[10.5px] uppercase tracking-[0.16em] ${dark ? 'text-white' : ''}`} style={{ background: dark ? INK : '#fff' }}>
      <span className="rounded-full px-2.5 py-1" style={{ background: dark ? SAGE : INK, color: dark ? INK : '#fff' }}>{a}</span>{b}
    </span>
  );
}

export function Words({ text, className = '', as: Tag = 'h2' }: { text: string; className?: string; as?: any }) {
  const words = text.split(' ');
  return (
    <Tag className={className} aria-label={text}>
      {words.map((w, k) => (
        <motion.span key={k} aria-hidden="true" className="inline-block mr-[0.24em] last:mr-0" initial={reduce() ? false : { opacity: 0, y: 18, filter: 'blur(8px)' }} whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: 0.6, delay: k * 0.05, ease: [0.2, 0.8, 0.2, 1] }}>{w}</motion.span>
      ))}
    </Tag>
  );
}

export function Head({ a, b, title, lead, center = true, children }: { a: string; b: string; title: string; lead?: string; center?: boolean; children?: any }) {
  return (
    <div className={`px-6 md:px-12 pt-14 md:pt-16 pb-14 ${center ? 'text-center flex flex-col items-center' : ''}`}>
      <Chip a={a} b={b} />
      <Words text={title} className={`font-geist text-[34px] md:text-[52px] tracking-[-0.03em] leading-[1.04] mt-8 ${center ? 'max-w-3xl' : 'max-w-xl'}`} />
      {lead && <p className={`text-[15px] md:text-base text-primary/60 leading-relaxed mt-6 ${center ? 'max-w-xl' : 'max-w-md'}`}>{lead}</p>}
      {children}
    </div>
  );
}

export function Pill({ to, children, light = false, href }: { to?: string; href?: string; children: any; light?: boolean }) {
  const cls = `group inline-flex items-center gap-2.5 rounded-full px-5 py-3 font-geist-mono text-[11px] uppercase tracking-[0.16em] transition-colors ${light ? 'bg-white border border-primary/15 hover:border-primary/40' : 'text-white hover:opacity-90'}`;
  const inner = <>{children}<ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" /></>;
  if (href) return <a href={href} className={cls} style={light ? { color: INK } : { background: INK }}>{inner}</a>;
  return <Link to={to || '/'} className={cls} style={light ? { color: INK } : { background: INK }}>{inner}</Link>;
}

export function Glass({ children, className = '' }: { children: any; className?: string }) {
  return <div className={`rounded-2xl bg-white/80 backdrop-blur-md ring-1 ring-white/70 shadow-[0_20px_60px_rgba(8,46,41,0.18)] ${className}`}>{children}</div>;
}

export function IconBox({ I, size = 'w-9 h-9' }: { I: any; size?: string }) {
  return <span className={`${size} rounded-lg grid place-items-center shrink-0`} style={{ background: SAGE, color: INK }}><I className="w-4 h-4" /></span>;
}

export function Photo({ src, pos = '50% 50%', className = '', children }: { src: string; pos?: string; className?: string; children?: any }) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <motion.img src={src} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: pos }} initial={reduce() ? false : { scale: 1.08 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ duration: 1.6, ease: [0.2, 0.8, 0.2, 1] }} />
      <div className="relative h-full">{children}</div>
    </div>
  );
}

/* ---------- 01 Platform: numbered accordion beside a live card ---------- */
const PILLAR_LINKS: [string, string][] = [['Search a building', '/search'], ['See pricing', '/pricing'], ['Find contractors', '/contractors'], ['Read the agreement', '/agreement']];
const PILLAR_PHOTO: [string, string][] = [['./heat-tower.jpg', '60% 50%'], ['./cutaway.jpg', '50% 55%'], ['./rooftop.jpg', '50% 75%'], ['./lakefront.jpg', '60% 60%']];

function Platform() {
  const [open, setOpen] = useState(0);
  const [held, setHeld] = useState(false);
  const [sub, setSub] = useState(0);
  useEffect(() => { if (reduce()) return; const t = setInterval(() => setSub((s) => (s + 1) % 4), 1400); return () => clearInterval(t); }, []);
  useEffect(() => { if (held || reduce()) return; const t = setTimeout(() => setOpen((o) => (o + 1) % 4), 8000); return () => clearTimeout(t); }, [open, held]);
  const pick = (k: number) => { setHeld(true); setOpen(k); };
  return (
    <section id="pillars">
      <Marker n={1} label="Platform" />
      <div className={RAIL}>
        <Head a="Four" b="Steps. One partner." title="Everything a building needs, from the first number to the verified bill." lead="Civic diagnoses the waste, plans the fixes with the money attached, matches a licensed contractor to each one, and proves the savings on your bill." />
        <div className="grid lg:grid-cols-[1fr_1.1fr] border-t border-primary/10">
          <div className="lg:border-r border-primary/10">
            {PILLARS.map((p, k) => {
              const on = k === open;
              return (
                <div key={p.key} className="border-b border-primary/10">
                  <button onClick={() => pick(k)} aria-expanded={on} className="w-full flex items-center gap-4 px-6 md:px-8 py-6 text-left">
                    <span className="font-geist-mono text-[11px] text-primary/50">[ {String(k + 1).padStart(2, '0')} ]</span>
                    <span className="font-geist text-xl flex-1">{p.key}</span>
                    <span className="w-7 h-7 rounded-full grid place-items-center transition-colors" style={on ? { background: INK, color: '#fff' } : { background: 'rgba(8,46,41,0.06)' }}>{on ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-hidden">
                        <div className="px-6 md:px-8 pb-8">
                          <h3 className="font-geist text-2xl md:text-[28px] tracking-tight leading-tight">{p.title}</h3>
                          <p className="text-[15px] text-primary/60 mt-3 max-w-md leading-relaxed">{p.lead}</p>
                          <ul className="mt-5 space-y-2.5">
                            {p.items.map(([h, t]) => <li key={h} className="flex gap-3 text-sm"><Check className="w-4 h-4 mt-0.5 shrink-0" style={{ color: ACCENT }} /><span><span className="font-medium">{h}.</span> <span className="text-primary/60">{t}</span></span></li>)}
                          </ul>
                          <div className="mt-6"><Pill to={PILLAR_LINKS[k][1]} light>{PILLAR_LINKS[k][0]}</Pill></div>
                          {!held && !reduce() && <div className="mt-6 h-0.5 bg-primary/10 overflow-hidden rounded"><motion.div key={open} className="h-full" style={{ background: INK }} initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 8, ease: 'linear' }} /></div>}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
          <Photo src={PILLAR_PHOTO[open][0]} pos={PILLAR_PHOTO[open][1]} className="min-h-[460px] lg:min-h-[560px]">
            <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(8,46,41,0) 40%, rgba(8,46,41,0.25))' }} />
            <div className="relative h-full grid place-items-center p-6 md:p-10">
              <AnimatePresence mode="wait">
                <motion.div key={open} initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5 }} className="w-full max-w-md">
                  <Glass className="p-5">
                    <div className="flex items-center gap-3 mb-4"><IconBox I={[Search, FileText, HardHat, TrendingUp][open]} /><p className="font-geist text-lg flex-1">{PILLARS[open].key}</p><span className="flex items-center gap-1.5 rounded-full bg-primary/[0.06] px-2.5 py-1 text-xs"><span className="w-1.5 h-1.5 rounded-full" style={{ background: '#4F8A5B' }} />{PILLARS[open].tag}</span></div>
                    <PillarArt i={open} sub={Math.min(sub, 3)} />
                  </Glass>
                </motion.div>
              </AnimatePresence>
            </div>
          </Photo>
        </div>
      </div>
    </section>
  );
}

/* ---------- 02 Why Civic: bento with status chips ---------- */
const WHY = [
  { I: Gauge, chip: ['54,000 buildings indexed', 'Six cities\' public data'], t: 'A fine estimate in seconds', d: "Search any benchmarked building in six cities and see its fine and energy use next to similar buildings in the same city.", img: ['./river.jpg', '50% 55%'] },
  { I: ShieldCheck, chip: ['License checked', 'State and city lookups'], t: 'Contractors you can trust', d: 'Every introduction is checked for license and insurance before your building is shared.', img: ['./rooftop.jpg', '50% 78%'] },
  { I: Building2, chip: ['Portfolios', 'Explorer, compare, pipeline'], t: 'One building or a portfolio', d: 'Owners start with one address. Managers and firms track many buildings, scores and follow-ups in one place.', img: ['./cutaway-tall.jpg', '50% 55%'] },
  { I: TrendingUp, chip: ['No savings, no fee', 'Weather-adjusted baseline'], t: 'Accountable for the result', d: 'Large buildings pay a share of savings only after they show up on the bill, measured against a baseline agreed in writing.', img: ['./lakefront.jpg', '50% 62%'] },
];

function Why() {
  return (
    <section>
      <Marker n={2} label="Why Civic" />
      <div className={RAIL}>
        <Head a="Why" b="Civic" title="Energy help that works the way buildings do." lead="Utilities diagnose, software reports and contractors install. Civic joins the steps, so somebody owns the result." />
        <div className="grid md:grid-cols-2 border-t border-primary/10">
          {WHY.map((w, k) => (
            <motion.div key={w.t} initial={reduce() ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: 0.6, delay: (k % 2) * 0.1 }} className={`border-b border-primary/10 ${k % 2 === 0 ? 'md:border-r' : ''}`}>
              <Photo src={w.img[0]} pos={w.img[1]} className="h-60 md:h-72">
                <div className="h-full grid place-items-center">
                  <Glass className="flex items-center gap-3 pl-2.5 pr-5 py-2.5"><IconBox I={w.I} /><span><span className="block text-[15px] font-medium leading-tight">{w.chip[0]}</span><span className="block text-xs text-primary/50">{w.chip[1]}</span></span></Glass>
                </div>
              </Photo>
              <div className="p-6 md:p-8">
                <p className="font-geist-mono text-[11px]">[ {String(k + 1).padStart(2, '0')} ]</p>
                <h3 className="font-geist text-2xl md:text-[28px] tracking-tight mt-3">{w.t}</h3>
                <p className="text-[15px] text-primary/60 mt-3 max-w-md leading-relaxed">{w.d}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- 03 How it works: address to plan, then the building trio ---------- */
const STEPS = ['Matching the city record', 'Applying the city\'s limits', 'Comparing similar buildings', 'Ranking every fix by gap closed'];

function Workflow() {
  const [step, setStep] = useState(reduce() ? 4 : 0);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!seen || reduce()) return;
    const t = setInterval(() => setStep((s) => (s >= 6 ? 0 : s + 1)), 1100);
    return () => clearInterval(t);
  }, [seen]);
  const done = Math.min(step, 4);
  return (
    <section>
      <Marker n={3} label="How it works" />
      <div className={RAIL}>
        <Head a="From" b="Address to verified bill" title="For the managers who answer for every building." lead="Civic is the end-to-end partner for the people responsible for a building's energy bill, from a two-flat to a high-rise.">
          <div className="flex flex-wrap justify-center gap-3 mt-8"><Pill to="/signup">Start for free</Pill><Pill to="/search" light>Find a building</Pill></div>
        </Head>
        <Photo src="./river.jpg" pos="50% 50%" className="border-t border-primary/10 md:aspect-square">
          <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(246,245,236,0) 45%, rgba(246,245,236,0.25))' }} />
          <motion.div onViewportEnter={() => setSeen(true)} viewport={{ once: true, margin: '-20%' }} className="relative h-full grid md:grid-cols-3 gap-4 md:gap-5 p-5 md:p-10 items-end content-end">
            <Glass className="p-6">
              <p className="font-geist-mono text-[10.5px] uppercase tracking-[0.16em] text-primary/50">[ Your building ]</p>
              <p className="font-geist text-xl leading-snug mt-4">“Show me what my building wastes, and what to fix first.”</p>
              <p className="flex items-center gap-2 mt-6 text-xs text-primary/55"><span className="w-7 h-7 rounded-full grid place-items-center text-white text-[10px] font-geist-mono" style={{ background: INK }}>YOU</span>Owner · just now</p>
            </Glass>
            <Glass className="p-6 min-h-[260px]">
              <div className="flex items-center gap-3"><IconBox I={done < 4 ? Loader2 : Check} /><p className="font-geist text-lg leading-tight">{done < 4 ? 'Reading 10 years of City records' : 'Plan ready'}</p></div>
              <div className="h-1 rounded-full bg-primary/10 mt-5 overflow-hidden"><motion.div className="h-full rounded-full" style={{ background: ACCENT }} animate={{ width: `${(done / 4) * 100}%` }} transition={{ duration: 0.6 }} /></div>
              <div className="mt-4 space-y-2">
                {STEPS.map((s, k) => (
                  <motion.p key={s} animate={{ opacity: k < done ? 1 : k === done ? 0.7 : 0.3 }} className="flex items-center gap-2.5 rounded-lg bg-primary/[0.04] px-3 py-2 text-[13px]">
                    <span className="w-4 h-4 rounded-full grid place-items-center shrink-0" style={k < done ? { background: SAGE } : { border: '1px solid rgba(8,46,41,0.2)' }}>{k < done && <Check className="w-2.5 h-2.5" />}</span>{s}
                  </motion.p>
                ))}
              </div>
            </Glass>
            <Glass className="p-6">
              <div className="flex items-center gap-3"><IconBox I={Sparkles} /><p className="font-geist text-lg flex-1">Your plan</p><span className="rounded-full px-2.5 py-1 text-xs" style={{ background: done >= 4 ? SAGE : 'rgba(8,46,41,0.06)' }}>{done >= 4 ? 'Ready' : 'Working'}</span></div>
              {[['Diagnose', 'Yearly loss vs similar buildings'], ['Plan', 'Fixes ranked, rebates stacked'], ['Fix', 'A licensed contractor per fix'], ['Verify', '12 months against the baseline']].map(([h, t], k) => (
                <div key={h} className={`flex items-baseline gap-4 py-3 ${k ? 'border-t border-primary/10' : 'mt-3'}`}>
                  <span className="font-geist text-3xl tracking-tight w-10">{String(k + 1).padStart(2, '0')}</span>
                  <span><span className="block text-sm font-medium">{h}</span><span className="block text-xs text-primary/55">{t}</span></span>
                </div>
              ))}
            </Glass>
          </motion.div>
        </Photo>
        <div className="grid md:grid-cols-3 border-t border-primary/10">
          {[[Search, 'Open the compliance view', 'A sample portfolio across 7 cities.', '/compliance'], [FileText, 'Check a building\'s fine', 'Free, in any of 7 cities.', '/check'], [HardHat, 'Request contractor quotes', 'One message, license checked.', '/contractors']].map(([I, h, t, to]: any, k) => (
            <Link key={h} to={to} className={`group flex items-start gap-4 p-6 md:p-8 hover:bg-white/60 transition-colors ${k < 2 ? 'md:border-r border-b md:border-b-0 border-primary/10' : ''}`}>
              <IconBox I={I} size="w-10 h-10" />
              <span className="flex-1"><span className="block font-geist text-lg">{h}</span><span className="block text-sm text-primary/55 mt-1">{t}</span></span>
              <ArrowRight className="w-4 h-4 mt-1.5 text-primary/40 group-hover:text-primary transition-colors" />
            </Link>
          ))}
        </div>
        <BuildingTrio />
      </div>
    </section>
  );
}

/* ---------- 04 Data: sources as an integrations grid ---------- */
const SOURCES: [any, string, string][] = [
  [Database, 'City Benchmarking', 'Energy use'], [Landmark, 'Building permits', 'Recent work'], [Building2, 'Cook County Assessor', 'Parcels'], [Star, 'ENERGY STAR', 'Scores'],
  [Zap, 'City data', 'Six cities'], [Flame, 'City laws', 'Limits and fines'], [Coins, 'PACE', 'Financing'], [Receipt, 'Your bills', 'Exact numbers'],
];

function DataSources() {
  return (
    <section>
      <Marker n={4} label="Data" />
      <div className={RAIL}>
        <Head a="Works" b="With public records" title="Built on the data cities already publish." lead="Every estimate starts from records buildings file with their city each year. Bills and utility data you share replace the estimates with your real numbers." />
        <div className="grid lg:grid-cols-[1fr_2fr] border-t border-primary/10">
          <div className="p-6 md:p-10 lg:border-r border-b lg:border-b-0 border-primary/10 flex flex-col justify-between gap-8">
            <div>
              <p className="font-geist-mono text-[10.5px] uppercase tracking-[0.16em] text-primary/50">[ Sources ]</p>
              <h3 className="font-geist text-2xl md:text-[28px] tracking-tight leading-tight mt-4">Every number traces back to a record you can check.</h3>
            </div>
            <div><Pill to="/data-sources" light>See data sources</Pill></div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4">
            {SOURCES.map(([I, n, c], k) => (
              <motion.div key={n} initial={reduce() ? false : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.05 }} className={`p-5 md:p-6 min-h-[150px] flex flex-col justify-between border-primary/10 ${k % 4 !== 3 ? 'md:border-r' : ''} ${k % 2 === 0 ? 'border-r md:border-r' : ''} ${k < 4 ? 'border-b' : 'max-md:border-b'}`}>
                <IconBox I={I} />
                <span><span className="block font-geist text-[15px]">{n}</span><span className="block text-xs text-primary/50 mt-0.5">{c}</span></span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 05 Results: stat cards with small visuals ---------- */
function Results() {
  return (
    <section>
      <Marker n={5} label="Coverage" />
      <div className={RAIL}>
        <Head a="Ten" b="Years of records" title="Built on six cities' building data." lead="Every benchmarked building in Chicago, New York, Boston, Seattle, Denver and DC, under one Civic ID, scored against peers in its own city." />
        <div className="grid md:grid-cols-3 border-t border-primary/10">
          <div className="p-6 md:p-8 md:border-r border-b md:border-b-0 border-primary/10 flex flex-col justify-between min-h-[300px]">
            <div className="grid grid-cols-12 gap-1.5" aria-hidden="true">{Array.from({ length: 48 }).map((_, k) => <motion.span key={k} className="aspect-square rounded-[3px]" initial={{ background: 'rgba(8,46,41,0.06)' }} whileInView={{ background: k % 7 === 3 ? ACCENT : k % 3 ? SAGE : 'rgba(8,46,41,0.12)' }} viewport={{ once: true }} transition={{ delay: k * 0.015 }} />)}</div>
            <div className="mt-10"><p className="font-geist text-6xl tracking-[-0.04em]"><Odometer value="54,000" /></p><p className="text-sm text-primary/60 mt-2">buildings in six cities, searchable by name or address</p></div>
          </div>
          <div className="p-6 md:p-8 md:border-r border-b md:border-b-0 border-primary/10 flex flex-col justify-between min-h-[300px]">
            <div aria-hidden="true">
              <div className="flex items-end gap-1.5 h-24">{Array.from({ length: 10 }).map((_, k) => <motion.span key={k} className="flex-1 rounded-t" style={{ background: k === 9 ? INK : SAGE }} initial={{ height: 0 }} whileInView={{ height: '100%' }} viewport={{ once: true }} transition={{ delay: k * 0.06, duration: 0.5 }} />)}</div>
              <div className="flex justify-between font-geist-mono text-[10px] text-primary/45 mt-2"><span>2014</span><span>2023</span></div>
            </div>
            <div className="mt-10"><p className="font-geist text-6xl tracking-[-0.04em]"><Odometer value="28,329" /></p><p className="text-sm text-primary/60 mt-2">Yearly energy reports filed by owners</p></div>
          </div>
          <div className="p-6 md:p-8 flex flex-col justify-between min-h-[300px]">
            <div className="flex flex-wrap gap-2" aria-hidden="true">{['NYC LL84', 'Boston BERDO', 'Seattle', 'Denver', 'DC DOEE', 'Chicago', 'ENERGY STAR'].map((t) => <span key={t} className="rounded-full border border-primary/15 bg-white/70 px-3 py-1.5 text-xs">{t}</span>)}</div>
            <div className="mt-10"><p className="font-geist text-6xl tracking-[-0.04em]"><Odometer value="2" /></p><p className="text-sm text-primary/60 mt-2">Utilities stacked in one plan, plus C-PACE financing</p></div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 06 Compare ---------- */
function Compare() {
  const ALTS = [
    ['Utility programs', 'Free assessments and rebates.', 'Stops after one assessment. You manage contractors and paperwork alone.'],
    ['Dashboards and ESG software', 'Portfolio reports and scores.', 'Stops at a report. Nothing gets fixed.'],
    ['National installers', 'Fund and install upgrades.', 'Stops at their own equipment, with large minimums and long contracts.'],
    ['Contractors', 'Free quotes for their trade.', 'Stops at one trade. No whole-building plan.'],
  ];
  return (
    <section>
      <Marker n={6} label="Compare" />
      <div className={RAIL}>
        <Head a="Where" b="Others stop" title="Everyone else stops at one step. Civic owns the result." lead="Civic carries a building from the first number to the verified bill. The owner keeps the equipment and local contractors do the work." />
        <div className="grid sm:grid-cols-2 md:grid-cols-4 border-t border-primary/10">
          {ALTS.map(([t, d, s], k) => (
            <div key={t} className={`p-6 min-h-[230px] flex flex-col border-b border-primary/10 ${k % 4 !== 3 ? 'md:border-r' : ''} ${k % 2 === 0 ? 'sm:border-r' : ''}`}>
              <p className="font-geist-mono text-[11px] text-primary/45">[ {String(k + 1).padStart(2, '0')} ]</p>
              <p className="font-geist text-xl mt-3">{t}</p><p className="text-sm text-primary/60 mt-1">{d}</p>
              <p className="mt-auto pt-6 text-sm"><span className="font-geist-mono text-[10px] uppercase tracking-widest text-primary/40 block mb-1">Where it stops</span><span className="text-primary/70">{s}</span></p>
            </div>
          ))}
        </div>
        <div className="p-6 md:p-10 text-white grid md:grid-cols-[1.2fr_1fr] gap-8 items-center" style={{ background: INK }}>
          <div>
            <p className="font-geist-mono text-[10.5px] uppercase tracking-[0.16em] text-white/55">Civic Energy</p>
            <p className="font-geist text-2xl md:text-3xl tracking-tight mt-3">Every building, every city's limit, one platform.</p>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[['7', 'Cities and their laws'], ['Free', 'Fine checker'], ['$1,800', 'Per building per year']].map(([v, l]) => <div key={l}><p className="font-geist text-3xl tracking-tight">{v}</p><p className="text-xs text-white/60 mt-1">{l}</p></div>)}
          </div>
        </div>
        <p className="px-6 md:px-10 py-6 text-sm text-primary/60 border-t border-primary/10">The City data is public, and free tools like ENERGY STAR Portfolio Manager build on it. <Link to="/why-civic" className="underline">See what Civic adds and what is live today</Link>, or read the <Link to="/resources/chicago-report" className="underline">Chicago Building Intelligence Report</Link>.</p>
      </div>
    </section>
  );
}

/* ---------- 07 Pricing ---------- */
function Pricing() {
  const tiers = [TIERS[0], TIERS[1], TIERS[3]];
  return (
    <section>
      <Marker n={7} label="Pricing" />
      <div className={RAIL}>
        <Head a="Simple" b="Pricing" title="Free to start. Paid from results." lead="Full insights are free for any building. Pay for a reviewed report when you need it on paper, or share savings only after they show up on the bill." />
        <div className="grid md:grid-cols-3 gap-4 p-4 md:p-6 border-t border-primary/10">
          {tiers.map((t: any, k) => {
            const hi = k === 1;
            return (
              <motion.div key={t.name} initial={reduce() ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.08 }} className={`rounded-2xl p-6 md:p-7 flex flex-col ${hi ? 'text-white md:-my-2 shadow-[0_30px_80px_rgba(8,46,41,0.25)]' : 'bg-white/70 ring-1 ring-primary/10'}`} style={hi ? { background: INK } : {}}>
                <div className="flex items-center justify-between gap-3"><p className="font-geist text-xl">{t.name}</p>{hi && <span className="rounded-full px-2.5 py-1 text-[11px]" style={{ background: SAGE, color: INK }}>{t.eyebrow}</span>}</div>
                <p className="font-geist text-4xl tracking-tight mt-6">{t.price}</p>
                <p className={`text-xs mt-1 ${hi ? 'text-white/55' : 'text-primary/50'}`}>{t.unit}</p>
                <p className={`text-sm mt-4 ${hi ? 'text-white/75' : 'text-primary/65'}`}>{t.for}</p>
                <Link to={t.cta[1]} className={`mt-6 rounded-full py-3 text-center font-geist-mono text-[11px] uppercase tracking-[0.16em] ${hi ? 'bg-white' : 'text-white'}`} style={hi ? { color: INK } : { background: INK }}>{t.cta[0]}</Link>
                <ul className={`mt-6 pt-6 space-y-2.5 border-t ${hi ? 'border-white/15' : 'border-primary/10'}`}>
                  {t.items.map((i: string) => <li key={i} className="flex gap-2.5 text-sm"><Check className="w-4 h-4 mt-0.5 shrink-0" style={{ color: hi ? SAGE : ACCENT }} /><span className={hi ? 'text-white/85' : ''}>{i}</span></li>)}
                </ul>
              </motion.div>
            );
          })}
        </div>
        <div className="flex justify-center pb-10 pt-4"><Pill to="/pricing" light>Compare all plans</Pill></div>
      </div>
    </section>
  );
}

/* ---------- 08 Library ---------- */
function Library() {
  const posts = [
    { cat: 'Insight', t: 'How your building is losing money without you knowing', d: 'Most large buildings pay for energy they never use. Here is where it goes and how to find it in your own numbers.', href: 'https://medium.com/@zecci77/here-is-a-cleaner-medium-style-version-of-your-article-with-a-more-professional-tone-and-no-792fc8751c26', img: ['./heat-tower.jpg', '50% 45%'] },
    { cat: 'Company', t: 'Built for Chicago, built for its people', href: 'https://medium.com/@zecci77/why-we-named-it-civic-energy-built-for-chicago-built-for-its-people-a21c27b929c9', img: ['./river.jpg', '50% 55%'] },
    { cat: 'Guide, coming soon', t: 'Benchmarking is due June 1: what to prepare', href: '' },
    { cat: 'Guide, coming soon', t: 'How C-PACE pays for upgrades through the tax bill', href: '' },
    { cat: 'Guide, coming soon', t: 'Local Law 97 and the 2030 limits, explained', href: '' },
  ];
  const card = (p: any, big = false) => {
    const inner = (
      <>
        {p.img ? <Photo src={p.img[0]} pos={p.img[1]} className={`${big ? 'aspect-[16/10]' : 'aspect-[16/9]'} rounded-xl`} /> : <div className="aspect-[16/9] rounded-xl grid place-items-center" style={{ background: 'rgba(8,46,41,0.04)', backgroundImage: 'repeating-linear-gradient(135deg, rgba(8,46,41,0.05) 0 1px, transparent 1px 12px)' }}><FileText className="w-6 h-6 text-primary/30" /></div>}
        <p className="font-geist-mono text-[10.5px] uppercase tracking-[0.16em] text-primary/50 mt-4">{p.cat}</p>
        <p className={`font-geist ${big ? 'text-2xl' : 'text-base'} leading-snug mt-1.5 group-hover:underline`}>{p.t}</p>
        {big && p.d && <p className="text-sm text-primary/60 mt-2">{p.d}</p>}
      </>
    );
    return p.href ? <a key={p.t} href={p.href} target="_blank" rel="noopener noreferrer" className="group block">{inner}</a> : <div key={p.t} className="opacity-60">{inner}</div>;
  };
  const [f, ...rest] = posts;
  return (
    <section>
      <Marker n={8} label="Library" />
      <div className={RAIL}>
        <Head a="Read" b="Guides and insights" title="Practical notes on building performance laws." lead="City laws, rebates, benchmarking and how-tos for owners, managers and boards." />
        <div className="grid md:grid-cols-2 border-t border-primary/10">
          <div className="p-6 md:p-8 md:border-r border-b md:border-b-0 border-primary/10">{card(f, true)}</div>
          <div className="grid grid-cols-2">{rest.map((p, k) => <div key={p.t} className={`p-5 md:p-6 border-primary/10 ${k % 2 === 0 ? 'border-r' : ''} ${k < 2 ? 'border-b' : ''}`}>{card(p)}</div>)}</div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 09 FAQ ---------- */
function Faq() {
  const [open, setOpen] = useState(0);
  const list = FAQS.slice(0, 7);
  return (
    <section>
      <Marker n={9} label="FAQ" />
      <div className={RAIL}>
        <div className="grid lg:grid-cols-[1fr_1.4fr]">
          <div className="lg:border-r border-primary/10"><div className="lg:sticky lg:top-24"><Head a="FAQ" b="Questions, answered" title="Everything you need to know." lead="Still curious? Search your building or read how the estimates are made." center={false}><div className="mt-8"><Pill to="/methodology" light>How it works</Pill></div></Head></div></div>
          <div className="border-t lg:border-t-0 border-primary/10">
            {list.map(([q, a], k) => {
              const on = k === open;
              return (
                <div key={q} className="border-b border-primary/10">
                  <button onClick={() => setOpen(on ? -1 : k)} aria-expanded={on} className="w-full flex items-center gap-4 px-6 md:px-8 py-6 text-left">
                    <span className="font-geist text-lg flex-1">{q}</span>
                    <span className="w-7 h-7 rounded-full grid place-items-center shrink-0 transition-colors" style={on ? { background: INK, color: '#fff' } : { background: 'rgba(8,46,41,0.06)' }}>{on ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {on && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35 }} className="overflow-hidden"><p className="px-6 md:px-8 pb-6 text-[15px] text-primary/65 leading-relaxed max-w-2xl">{a}</p></motion.div>}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 10 Get started ---------- */
function GetStarted() {
  return (
    <section>
      <Marker n={10} label="Get started" />
      <div className={RAIL}>
        <div className="grid lg:grid-cols-[1.3fr_1fr] border-b border-primary/10">
          <div className="px-6 md:px-12 py-14 md:py-20 lg:border-r border-b lg:border-b-0 border-primary/10">
            <Words text="Put every building under its limit." className="font-geist text-[38px] md:text-[60px] tracking-[-0.035em] leading-[1.02] max-w-xl" />
            <p className="text-[15px] md:text-base text-primary/60 leading-relaxed mt-6 max-w-md">Check any building's fine free in seven cities. Managers pay $1,800 per building a year for the compliance platform. Contractors, never owners, pay a fee on completed projects.</p>
            <div className="flex flex-wrap gap-3 mt-8"><Pill to="/check">Check a building</Pill><Pill to="/compliance" light>See a sample portfolio</Pill></div>
            <p className="text-xs text-primary/50 mt-5">Free fine checker · No card needed</p>
          </div>
          <Photo src="./lakefront.jpg" pos="45% 60%" className="min-h-[380px]">
            <div className="h-full flex flex-col justify-center gap-4 p-6 md:p-10">
              <Glass className="p-6"><p className="font-geist text-5xl tracking-[-0.04em]">7 cities</p><p className="text-sm text-primary/60 mt-1">New York, Washington State, Boston, Denver, DC, St. Louis, Chicago</p></Glass>
              <div className="grid grid-cols-2 gap-4">
                <Glass className="p-5"><p className="text-xs text-primary/55">New York fine per ton</p><p className="font-geist text-3xl tracking-tight mt-2">$268</p></Glass>
                <Glass className="p-5"><p className="text-xs text-primary/55">Fine checker</p><p className="font-geist text-3xl tracking-tight mt-2">Free</p></Glass>
              </div>
            </div>
          </Photo>
        </div>
      </div>
      <div className={`${RAIL} h-16 md:h-24`} />
    </section>
  );
}

/* ---------- Cities: every law Civic covers ---------- */
function CitiesSection() {
  const list = [...CITIES].sort((a, b) => a.order - b.order);
  const tone: Record<string, [string, string]> = { Fining: [ACCENT, '#fff'], Deadline: ['#F3C89A', INK], Watch: [SAGE, INK], 'Test bench': ['rgba(8,46,41,.08)', INK] };
  return (
    <section className="border-b border-primary/10">
      <div className={RAIL}>
        <Head a="Cities" b="7 laws, one platform" title="One platform for every city that fines buildings." lead="Civic knows each city's limits, fines and deadlines. A manager sees every building's gap in one place, whatever city it is in.">
          <div className="mt-8 flex flex-wrap justify-center gap-3"><Pill to="/check">Check a building</Pill><Pill to="/cities" light>All cities</Pill></div>
        </Head>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-primary/10">
          {list.map((c, i) => (
            <Link key={c.id} to={`/cities/${c.id}`} className={`group p-6 md:p-7 border-b border-primary/10 hover:bg-white/60 transition-colors ${i % 4 !== 3 ? 'lg:border-r' : ''} ${i % 2 === 0 ? 'sm:border-r lg:border-r' : ''} border-primary/10`}>
              <span className="inline-flex rounded-full px-2.5 py-1 font-geist-mono text-[10px] uppercase tracking-[0.14em]" style={{ background: tone[c.stage][0], color: tone[c.stage][1] }}>{c.stage}</span>
              <p className="font-geist text-2xl tracking-tight mt-5">{c.name}</p>
              <p className="font-geist-mono text-[10.5px] uppercase tracking-[0.14em] text-primary/50 mt-1">{c.law}</p>
              <p className="text-sm text-primary/65 mt-4 leading-relaxed">{c.penalty}.</p>
              <span className="inline-flex items-center gap-1 mt-5 font-geist-mono text-[10.5px] uppercase tracking-[0.14em] text-primary/50 group-hover:text-primary">Rules and dates <ArrowRight className="w-3 h-3" /></span>
            </Link>
          ))}
          <Link to="/compliance" className="group p-6 md:p-7 border-b border-primary/10 flex flex-col justify-between text-white" style={{ background: INK }}>
            <p className="font-geist text-2xl tracking-tight leading-snug">See a sample portfolio across six cities.</p>
            <span className="inline-flex items-center gap-1 mt-6 font-geist-mono text-[10.5px] uppercase tracking-[0.14em] text-white/70 group-hover:text-white">Open compliance <ArrowRight className="w-3 h-3" /></span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export function HomeSections() {
  return (
    <div className="text-primary">
      <Platform />
      <CitiesSection />
      <Why />
      <Workflow />
      <DataSources />
      <Results />
      <Compare />
      <Pricing />
      <Library />
      <Faq />
      <GetStarted />
    </div>
  );
}
