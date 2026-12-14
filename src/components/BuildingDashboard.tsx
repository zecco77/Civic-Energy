import { cityById, assess, CBuilding, CityId, money } from '../lib/cities';
import { TYPE } from '../lib/finder';
import { CITY_NAMES } from '../lib/intel';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Share2, Plus, Check, Search, ClipboardList, Wrench, BadgeCheck, Info, ExternalLink, Lightbulb, Flame, Wind, Gauge, Plug, ShieldCheck, ArrowRight } from '../icons';
import { Stamp } from '../icons';
import { BenchmarkingData } from '../services/chicagoData';
import { calculateFinancials, formatCurrency } from '../services/financials';
import { loadBenchmarking, latestPerBuilding, getBuildingHistory } from '../services/localBenchmarking';
import { onSession, findPortfolio, addPortfolio, deletePortfolio, Session } from '../lib/backend';
import { CONTRACTOR_DIRECTORY, LICENSE_LOOKUP_URL, quoteRequestText, ContractorCategory } from '../data/contractors';
import { QuoteRequest } from './QuoteRequest';
import { BillUpload } from './BillUpload';

/*
  The building dashboard, rebuilt to be readable by anyone: four steps (Diagnose, Plan, Fix, Verify),
  plain-language sentences above every number, real year-by-year history from the City of Chicago
  benchmarking data, and every estimate labelled as an estimate.
*/

const INK = '#082E29';
const ACCENT = '#FF7500';
const SAGE = '#C9D1BC';
const GOOD = '#4F8A5B';

type Step = 'diagnose' | 'plan' | 'fix' | 'verify';
const STEPS: { key: Step; n: number; label: string; plain: string; icon: any }[] = [
  { key: 'diagnose', n: 1, label: 'Diagnose', plain: "What's happening", icon: Search },
  { key: 'plan', n: 2, label: 'Plan', plain: 'What to fix first', icon: ClipboardList },
  { key: 'fix', n: 3, label: 'Fix', plain: 'Get it done', icon: Wrench },
  { key: 'verify', n: 4, label: 'Verify', plain: 'Prove the savings', icon: BadgeCheck },
];

type Action = { key: string; title: string; plain: string; icon: any; share: number; payback: number; category: ContractorCategory; rebate: string };

const fmt = (n: number) => formatCurrency(Math.max(0, n));
const short = (n: number) => { const v = Math.max(0, n); return v >= 1e6 ? `$${(v / 1e6).toFixed(v >= 1e7 ? 1 : 2)}M` : v >= 1e4 ? `$${Math.round(v / 1e3)}K` : fmt(v); };
const around = (n: number) => `${fmt(n * 0.87)} to ${fmt(n * 1.15)}`;
const num = (s?: string) => { const v = parseFloat(s || ''); return isFinite(v) ? v : NaN; };

function Card({ children, className = '' }: { children: any; className?: string }) {
  return <div className={`rounded-2xl bg-white border border-black/[0.06] ${className}`}>{children}</div>;
}
function Label({ children }: { children: any }) {
  return <p className="font-geist-mono text-[10px] uppercase tracking-[0.18em] text-primary/50 flex items-center gap-0.5">{children}</p>;
}

/* Year-by-year energy use: quiet gridlines, a dashed typical line, the latest year in orange, a hover readout. */
function HistoryChart({ rows, typical, typeLabel }: { rows: { year: string; v: number }[]; typical: number | null; typeLabel: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(560);
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width)))); ro.observe(el); return () => ro.disconnect(); }, []);
  const H = 230, L = 34, Rt = 8, T = 14, B = 24;
  const max = Math.max(...rows.map((r) => r.v), typical || 0) * 1.12;
  const step = max > 150 ? 50 : max > 60 ? 25 : 10;
  const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const bw = (W - L - Rt) / rows.length;
  const last = rows.length - 1;
  const shown = hover ?? last;
  const first = rows[0].v, latest = rows[last].v;
  const change = first > 0 ? (latest - first) / first : 0;
  return (
    <div ref={box} className="w-full min-w-0 overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 mt-3">
        <p className="font-geist text-[26px] leading-none tabular-nums">{rows[shown].v.toFixed(0)}<span className="text-sm text-primary/45 ml-1.5">kBtu / sq ft in {rows[shown].year}</span></p>
        <p className="text-xs text-primary/55 tabular-nums">{change <= 0 ? 'Down' : 'Up'} {Math.abs(change * 100).toFixed(0)}% since {rows[0].year}</p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block mt-3 select-none" role="img" aria-label={`Energy use per square foot by year, ${rows[0].year} to ${rows[last].year}`} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - Rt} y1={y(t)} y2={y(t)} stroke={INK} strokeOpacity={t === 0 ? 0.18 : 0.07} />
            <text x={L - 8} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill={INK} fillOpacity="0.45">{t}</text>
          </g>
        ))}
        {rows.map((r, i) => {
          const w = Math.min(28, bw * 0.56), x = L + i * bw + (bw - w) / 2, on = i === shown;
          return (
            <g key={r.year} onMouseEnter={() => setHover(i)} style={{ cursor: 'default' }}>
              <rect x={L + i * bw} y={T} width={bw} height={H - T - B} fill="transparent" />
              <motion.rect initial={{ height: 0, y: y(0) }} animate={{ height: y(0) - y(r.v), y: y(r.v) }} transition={{ duration: 0.6, delay: i * 0.03 }}
                x={x} width={w} rx={3} fill={i === last ? ACCENT : SAGE} fillOpacity={hover == null || on ? 1 : 0.55} />
              <text x={x + w / 2} y={H - 7} textAnchor="middle" fontSize="10" fill={INK} fillOpacity={on ? 0.85 : 0.45}>{`'${r.year.slice(2)}`}</text>
            </g>
          );
        })}
        {typical != null && (
          <g pointerEvents="none">
            <line x1={L} x2={W - Rt} y1={y(typical)} y2={y(typical)} stroke={INK} strokeOpacity="0.55" strokeDasharray="4 4" />
          </g>
        )}
      </svg>
      <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-[11px] text-primary/60">
        <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm" style={{ background: SAGE }} />Earlier years</span>
        <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm" style={{ background: ACCENT }} />Latest year</span>
        {typical != null && <span className="flex items-center gap-1.5"><i className="w-4 border-t border-dashed" style={{ borderColor: INK }} />Typical {typeLabel}: {typical.toFixed(0)}</span>}
      </div>
    </div>
  );
}

function Tip({ text }: { text: string }) {
  return (
    <span className="relative group inline-flex align-middle ml-1">
      <Info className="w-3.5 h-3.5 text-primary/35" aria-hidden="true" />
      <span role="tooltip" className="pointer-events-none absolute z-20 left-1/2 -translate-x-1/2 bottom-6 w-56 rounded-lg bg-primary text-white text-xs leading-snug p-2.5 opacity-0 group-hover:opacity-100 transition-opacity">{text}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

/* The fine this building faces under its own city's law, from its public data. */
function ComplianceCard({ building }: { building: BenchmarkingData }) {
  const id = (building.city || 'chicago') as CityId;
  const city = cityById(id);
  if (!city) return null;
  const n = (v?: string) => { const x = parseFloat(v || ''); return Number.isFinite(x) ? x : 0; };
  const sqft = n(building.gross_floor_area_buildings_sq_ft);
  if (!sqft) return null;
  const cb: CBuilding = { name: building.property_name, city: id, type: (TYPE[id] ? TYPE[id](building.primary_property_type || '') : city.types[0].key), sqft,
    kwh: n(building.electricity_use_kbtu) / 3.412, therms: n(building.natural_gas_use_kbtu) / 100, oilGal: n(building.oil_kbtu) / 138.5, steamKbtu: n(building.district_steam_use_kbtu),
    targetEui: building.target_eui, targetEui2: building.target_eui_2, score: n(building.energy_star_score) || undefined };
  const a = assess(cb);
  const p = a.periods[1];
  const known = city.metric === 'emissions' || (city.metric === 'eui' && !!cb.targetEui);
  return (
    <div className="rounded-xl border border-black/[0.06] bg-white p-4">
      <div className="flex items-center justify-between gap-2"><Label>{city.law}</Label><span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: city.metric === 'none' ? 'rgba(8,46,41,.06)' : p.ok ? '#E8EEDF' : '#FFF1E3', color: city.metric === 'none' ? INK : p.ok ? '#355E3B' : '#A34B00' }}>{city.metric === 'none' ? 'Reporting only' : !known ? 'Needs target' : p.ok ? 'Under limit' : 'Over limit'}</span></div>
      {city.metric === 'none' ? <p className="text-xs text-primary/55 mt-2">{city.name} requires reporting, not improvement. The value here is the energy bill.</p> : known ? (<>
        <p className="font-geist text-lg mt-1.5" style={{ color: p.fine ? ACCENT : INK }}>{money(p.fine)} a year</p>
        <p className="text-[11px] text-primary/50">Estimated fine, {p.label}{a.periods[0].fine ? ` (now ${money(a.periods[0].fine)} a year)` : ''}</p>
      </>) : <p className="text-xs text-primary/55 mt-2">{city.name} sets a target for each building. Enter it in the fine checker to see the fine.</p>}
      <Link to={`/check?city=${id}`} className="inline-flex mt-3 text-xs underline underline-offset-4">Check with your own numbers</Link>
    </div>
  );
}

export function BuildingDashboard({ building, onBack, preview = false }: { building: BenchmarkingData; onBack: () => void; preview?: boolean }) {
  const cityId = building.city || 'chicago';
  const isChi = cityId === 'chicago';
  const cityLabel = CITY_NAMES[cityId] || 'Chicago';
  const [step, setStep] = useState<Step>('diagnose');
  const [history, setHistory] = useState<BenchmarkingData[]>([]);
  const [peers, setPeers] = useState<{ pct: number | null; n: number; median: number | null }>({ pct: null, n: 0, median: null });
  const [refined, setRefined] = useState<any>(null);
  const [picked, setPicked] = useState<string[] | null>(null);
  const [quote, setQuote] = useState<{ text: string; name?: string; link?: string; title?: string; subject?: string; shareOnly?: boolean } | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const name = building.property_name || building.address;
  const base = useMemo(() => calculateFinancials(building), [building]);
  const f = useMemo(() => (refined ? { ...base, ...refined } : base), [base, refined]);

  useEffect(() => { if (!preview) window.scrollTo(0, 0); }, [building.id, preview]);
  useEffect(() => { getBuildingHistory(building.id).then(setHistory).catch(() => setHistory([])); }, [building.id]);
  useEffect(() => {
    loadBenchmarking().then((rows) => {
      const latest = latestPerBuilding(rows);
      const type = building.primary_property_type;
      const arr = latest.filter((b) => (b.city || 'chicago') === cityId && b.primary_property_type === type && num(b.site_eui_kbtu_sq_ft) > 0).map((b) => num(b.site_eui_kbtu_sq_ft)).sort((a, b) => a - b);
      const e = num(building.site_eui_kbtu_sq_ft);
      if (!arr.length || !(e > 0)) { setPeers({ pct: null, n: arr.length, median: arr.length ? arr[Math.floor(arr.length / 2)] : null }); return; }
      const below = arr.filter((v) => v < e).length;
      setPeers({ pct: below / arr.length, n: arr.length, median: arr[Math.floor(arr.length / 2)] });
    }).catch(() => {});
  }, [building]);
  useEffect(() => preview ? undefined : onSession(async (s) => { setSession(s); if (s) { try { setSavedId(await findPortfolio(building.id)); } catch { /* ignore */ } } }), [building.id]);

  const toggleSave = async () => {
    if (!session) { window.location.hash = '#/signup'; return; }
    setSaving(true);
    try {
      if (savedId) { await deletePortfolio(savedId); setSavedId(null); }
      else {
        setSavedId(await addPortfolio({
          buildingId: building.id, propertyName: building.property_name || '', address: building.address || '', propertyType: building.primary_property_type || '',
          sqFt: num(building.gross_floor_area_buildings_sq_ft) || 0, yearBuilt: parseInt(building.year_built || '0', 10) || 0, energyStarScore: num(building.energy_star_score) || 0,
          ghgEmissions: num(building.total_ghg_emissions_metric_tons_co2e) || 0, customName: name, latitude: building.latitude || '', longitude: building.longitude || '',
        }));
      }
    } finally { setSaving(false); }
  };

  // what to fix, ranked by payback
  const actions: (Action & { save: number; cost: number; net: number })[] = useMemo(() => {
    const d = f.diagnostics;
    const list: Action[] = [
      { key: 'lighting', title: 'LED lighting and sensors', plain: 'Swap old lights for LEDs and add sensors so lights switch off in empty spaces.', icon: Lightbulb, share: d.lighting, payback: 2.5, category: 'Lighting and Controls', rebate: isChi ? 'ComEd lighting incentives' : 'Local utility lighting incentives' },
      { key: 'hvac', title: 'Tune up heating and cooling', plain: 'Optimize boilers, rooftop units and schedules so equipment only runs when people need it.', icon: Flame, share: d.hvac, payback: 3.5, category: 'HVAC Upgrades', rebate: isChi ? 'ComEd HVAC incentives, Peoples Gas rebates' : 'Local utility HVAC incentives' },
      { key: 'envelope', title: 'Seal air leaks and insulate', plain: 'Seal gaps around windows, doors and the roof so warm air stays inside in winter.', icon: Wind, share: d.envelope, payback: 5, category: 'Building Envelope', rebate: isChi ? 'Peoples Gas rebates' : 'Local gas utility rebates' },
      { key: 'controls', title: 'Smarter building controls', plain: 'Controls that trim peak-demand charges and keep equipment on a schedule.', icon: Gauge, share: d.peakDemand, payback: 3, category: 'Energy Auditors', rebate: 'Start with a retro-commissioning study' },
      { key: 'plug', title: 'Switch off equipment left on', plain: 'Timers and smart power strips for equipment that runs all night.', icon: Plug, share: d.plugLoad, payback: 1.5, category: 'Lighting and Controls', rebate: isChi ? 'ComEd small business offerings' : 'Local utility business programs' },
    ];
    return list.filter((a) => a.share > 1).map((a) => { const save = a.share * 0.8; const net = save * a.payback; return { ...a, save, net, cost: net / 0.75 }; }).sort((a, b) => a.payback - b.payback);
  }, [f]);
  const chosen = picked ?? actions.map((a) => a.key);
  const sel = actions.filter((a) => chosen.includes(a.key));
  const plan = sel.reduce((s, a) => ({ save: s.save + a.save, cost: s.cost + a.cost, net: s.net + a.net }), { save: 0, cost: 0, net: 0 });
  const payback = plan.save > 0 ? plan.net / plan.save : 0;

  const score = num(building.energy_star_score);
  const eui = num(building.site_eui_kbtu_sq_ft);
  const confidence = !isNaN(score) && num(building.electricity_use_kbtu) > 0 ? 'High' : eui > 0 ? 'Medium' : 'Low';
  const wasteLevel = f.savingsPotentialPercentage > 12 ? { t: 'Significant waste', c: '#C9584A', bg: 'bg-[#C9584A]/10' } : f.savingsPotentialPercentage > 4 ? { t: 'Some waste', c: '#B76E00', bg: 'bg-[#FF7500]/10' } : { t: 'Running efficiently', c: GOOD, bg: 'bg-[#4F8A5B]/10' };

  const share = () => setQuote({
    shareOnly: true, title: 'Share this report', subject: `Energy report: ${name}`,
    text: [`Energy report for ${name} (${building.address})`, '', `Yearly energy spend: about ${fmt(f.totalAnnualCost)}`, `Likely waste: about ${fmt(f.savingsPotential)} a year`,
      peers.pct != null ? `Uses more energy than ${Math.round(peers.pct * 100)}% of ${peers.n} similar ${building.primary_property_type || ''} buildings in ${cityLabel}` : '',
      '', 'Fix first:', ...actions.slice(0, 3).map((a, i) => `${i + 1}. ${a.title}: saves about ${fmt(a.save)} a year, pays back in about ${a.payback} years`),
      '', `Estimates from ${cityLabel} public benchmarking data, by Civic Energy.`].filter((l) => l !== '').join('\n'),
  });

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hist = history.filter((h) => num(h.site_eui_kbtu_sq_ft) > 0);
  const histMax = Math.max(1, ...hist.map((h) => num(h.site_eui_kbtu_sq_ft)), peers.median || 0);

  return (
    <div className={preview ? 'bg-[#F6F5EC] text-primary p-6 pointer-events-none select-none' : 'min-h-screen bg-[#F6F5EC] text-primary pt-6 pb-12'} aria-hidden={preview || undefined}>
      <div className={preview ? '' : 'max-w-[1320px] mx-auto px-3 sm:px-6'}>
        {/* header */}
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={onBack} aria-label="Back" className="w-10 h-10 rounded-full grid place-items-center bg-white border border-black/5 hover:bg-black/5 shrink-0"><ArrowLeft className="w-4 h-4" /></button>
            <div className="min-w-0">
              <p className="text-xs text-primary/50"><Link to="/profile" className="hover:underline">My buildings</Link> / {building.primary_property_type || 'Building'}</p>
              <h1 className="font-geist text-xl sm:text-[26px] tracking-[-0.01em] truncate">{name}</h1>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={share} className="h-10 px-4 rounded-full bg-white border border-black/10 text-sm flex items-center gap-2 hover:bg-black/5"><Share2 className="w-4 h-4" /> Share</button>
            <button onClick={toggleSave} disabled={saving} className="h-10 px-4 rounded-full bg-white border border-black/10 text-sm flex items-center gap-2 hover:bg-black/5">{savedId ? <><Check className="w-4 h-4" style={{ color: GOOD }} /> Saved</> : <><Plus className="w-4 h-4" /> Save building</>}</button>
            <button onClick={() => setStep('fix')} className="h-10 px-5 rounded-full text-white text-sm font-medium" style={{ background: INK }}>Request quotes</button>
          </div>
        </div>

        {/* the app shell */}
        <div className="mt-4 rounded-[22px] bg-[#FBFBF7] border border-black/[0.06] shadow-[0_30px_80px_-40px_rgba(8,46,41,0.35)] overflow-hidden lg:grid lg:grid-cols-[230px_1fr_300px]">
          {/* steps */}
          <nav aria-label="Steps" className="border-b lg:border-b-0 lg:border-r border-black/[0.06] p-3 lg:p-4 bg-[#F8F8F2]">
            <p className="hidden lg:block font-geist-mono text-[10px] uppercase tracking-[0.18em] text-primary/45 px-2 mb-3">Four steps</p>
            <div className="flex lg:flex-col gap-1 overflow-x-auto">
              {STEPS.map((s) => (
                <button key={s.key} onClick={() => setStep(s.key)} aria-current={step === s.key ? 'step' : undefined}
                  className={`shrink-0 text-left rounded-xl px-3 py-2.5 flex items-center gap-3 transition-colors ${step === s.key ? 'bg-white shadow-sm border border-black/[0.06]' : 'hover:bg-black/[0.03]'}`}>
                  <s.icon className={`w-8 h-8 shrink-0 transition-transform ${step === s.key ? 'scale-110' : 'opacity-70'}`} />
                  <span><span className="block text-sm font-medium">{s.label}</span><span className="hidden lg:block text-xs text-primary/50">{s.plain}</span></span>
                </button>
              ))}
            </div>
            <div className="hidden lg:block mt-6 px-2 space-y-2 text-sm">
              <p className="font-geist-mono text-[10px] uppercase tracking-[0.18em] text-primary/45 pb-1">Workspace</p>
              <Link to="/profile" className="block text-primary/70 hover:text-primary">My buildings</Link>
              <Link to={`/building/${building.id}`} className="block text-primary/70 hover:text-primary">Full profile and scenarios</Link>
              <Link to={`/report/building/${building.id}`} className="block text-primary/70 hover:text-primary">Print data sheet</Link>
              <Link to="/compare" className="block text-primary/70 hover:text-primary">Compare buildings</Link>
              <Link to="/portfolios" className="block text-primary/70 hover:text-primary">Portfolios and pipeline</Link>
              <Link to="/tools/roi" className="block text-primary/70 hover:text-primary">ROI calculator</Link>
              <Link to="/contractors" className="block text-primary/70 hover:text-primary">Contractors</Link>
              <Link to="/agreement" className="block text-primary/70 hover:text-primary">Savings agreement</Link>
              <Link to="/methodology" className="block text-primary/70 hover:text-primary">How we estimate</Link>
            </div>
          </nav>

          {/* main */}
          <main className="@container p-4 sm:p-6 min-w-0">
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
                {step === 'diagnose' && (
                  <div className="space-y-4">
                    <div>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${wasteLevel.bg}`} style={{ color: wasteLevel.c }}>{wasteLevel.t}</span>
                      <p className="font-geist text-[22px] sm:text-[26px] leading-[1.25] tracking-[-0.01em] mt-3 max-w-2xl">
                        This building spends about <span className="font-medium">{fmt(f.totalAnnualCost)}</span> a year on energy. About <span className="font-medium" style={{ color: ACCENT }}>{fmt(f.savingsPotential)}</span> of that is likely waste you could recover.
                      </p>
                      <p className="text-sm text-primary/55 mt-2">That's about {fmt(f.savingsPotential / 12)} a month, or {fmt(f.savingsPotential / 365)} every day.</p>
                    </div>
                    <div className="grid grid-cols-2 @[520px]:grid-cols-4 gap-2.5">
                      <Card className="p-4 flex flex-col gap-0"><Label>Spend<Tip text="Estimated from the building's reported electricity and gas use at typical commercial rates for this city." /></Label><p className="font-geist text-[24px] @[760px]:text-[28px] leading-none tabular-nums mt-2.5" title={fmt(f.totalAnnualCost)}>{short(f.totalAnnualCost)}</p><p className="text-[11px] text-primary/50 mt-2.5">${(f.totalAnnualCost / Math.max(1, num(building.gross_floor_area_buildings_sq_ft) || 1)).toFixed(2)} per sq ft</p></Card>
                      <Card className="p-4 flex flex-col gap-0"><Label>Waste<Tip text="Energy this building likely uses beyond an efficient building of its type. Shown as a range because it is an estimate." /></Label><p className="font-geist text-[24px] @[760px]:text-[28px] leading-none tabular-nums mt-2.5" style={{ color: ACCENT }} title={fmt(f.savingsPotential)}>{short(f.savingsPotential)}</p><p className="text-[11px] text-primary/50 mt-2.5 tabular-nums">{short(f.savingsPotential * 0.87)} to {short(f.savingsPotential * 1.15)}</p></Card>
                      <Card className="p-4 flex flex-col gap-0"><Label>ENERGY STAR<Tip text="A 1 to 100 rating from the EPA. 50 is typical, 75 or higher is efficient." /></Label><p className="font-geist text-[24px] @[760px]:text-[28px] leading-none tabular-nums mt-2.5">{isNaN(score) ? 'Not rated' : <>{score}<span className="text-sm text-primary/40"> / 100</span></>}</p>
                        {!isNaN(score) && <div className="mt-3 h-1 rounded-full bg-primary/[0.08] relative"><span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${score}%`, background: score >= 75 ? GOOD : score >= 50 ? INK : ACCENT }} /><span className="absolute -top-1 w-px h-3 bg-primary/50" style={{ left: '75%' }} /></div>}
                        <p className="text-[11px] text-primary/50 mt-2">Target 75+</p></Card>
                      <Card className="p-4 flex flex-col gap-0"><Label>Vs peers<Tip text="Energy use per square foot compared with every building of the same type in this city's data." /></Label>
                        <p className="font-geist text-[24px] @[760px]:text-[28px] leading-none tabular-nums mt-2.5" style={{ color: peers.pct != null && peers.pct > 0.5 ? ACCENT : peers.pct != null ? GOOD : undefined }}>{peers.pct == null ? '...' : `${Math.round((peers.pct > 0.5 ? peers.pct : 1 - peers.pct) * 100)}%`}</p>
                        <p className="text-[11px] text-primary/50 mt-2.5 leading-snug">{peers.pct == null ? 'Loading city data' : `${peers.pct > 0.5 ? 'More' : 'Less'} energy than ${peers.n.toLocaleString()} ${(building.primary_property_type || 'building').toLowerCase()}s`}</p></Card>
                    </div>

                    <div className="grid @[760px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3 [&>*]:min-w-0">
                      <Card className="p-5">
                        <Label>Energy use over the years</Label>
                        {hist.length > 1 ? (
                          <HistoryChart rows={hist.map((h) => ({ year: String(h.data_year), v: num(h.site_eui_kbtu_sq_ft) }))} typical={peers.median} typeLabel={(building.primary_property_type || 'building').toLowerCase()} />
                        ) : (
                          <div className="mt-4">
                            <div className="flex items-end gap-1.5 h-40">{months.map((m, i) => { const k = [1.25, 1.2, 1.0, 0.8, 0.75, 0.95, 1.15, 1.15, 0.9, 0.8, 1.0, 1.2][i]; return <div key={m} className="flex-1 flex flex-col items-center justify-end h-full"><div className="w-full rounded-t" style={{ height: `${k * 60}%`, background: SAGE }} /><span className="text-[10px] text-primary/50 mt-1">{m[0]}</span></div>; })}</div>
                            <p className="text-[11px] text-primary/50 mt-2">Only one year in the city data, so this shows a typical seasonal pattern for about {fmt(f.totalAnnualCost / 12)} a month. Upload bills for your real months.</p>
                          </div>
                        )}
                        <p className="text-[11px] text-primary/45 mt-3">Energy per square foot as reported to the city. Lower is better.</p>
                      </Card>
                      <Card className="p-5">
                        <Label>Where the waste goes</Label>
                        <ul className="mt-4 space-y-3.5">
                          {([['Heating, cooling', f.diagnostics.hvac, Flame], ['Air leaks', f.diagnostics.envelope, Wind], ['Lighting', f.diagnostics.lighting, Lightbulb], ['Peak demand', f.diagnostics.peakDemand, Gauge], ['Left on overnight', f.diagnostics.plugLoad, Plug]] as any[]).sort((a, b) => b[1] - a[1]).map(([label, v, Icon]: any) => {
                            const tot = Math.max(1, f.estimatedWastedEnergy); return (
                              <li key={label}>
                                <div className="flex items-center justify-between text-sm gap-3"><span className="flex items-center gap-2 min-w-0"><Icon className="w-3.5 h-3.5 text-primary/40 shrink-0" /><span className="truncate">{label}</span></span><span className="tabular-nums text-primary/75 shrink-0" title={fmt(v)}>{short(v)}<span className="text-primary/40 text-xs ml-2 inline-block w-8 text-right">{Math.round((v / tot) * 100)}%</span></span></div>
                                <div className="mt-1.5 h-1.5 rounded-full bg-primary/[0.06] overflow-hidden"><motion.div initial={{ width: 0 }} animate={{ width: `${(v / tot) * 100}%` }} transition={{ duration: 0.6 }} className="h-full rounded-full" style={{ background: ACCENT }} /></div>
                              </li>
                            ); })}
                        </ul>
                        <div className="mt-5 pt-4 border-t border-black/[0.06]">
                          <Label>What the energy is</Label>
                          <div className="flex h-1.5 rounded-full overflow-hidden mt-3 gap-0.5"><span style={{ width: `${(f.electricityCost / Math.max(1, f.totalAnnualCost)) * 100}%`, background: INK }} /><span className="flex-1" style={{ background: SAGE }} /></div>
                          <div className="flex justify-between gap-3 text-[11px] text-primary/60 mt-2 tabular-nums"><span><i className="inline-block w-2 h-2 rounded-sm mr-1.5" style={{ background: INK }} />Electricity {Math.round((f.electricityCost / Math.max(1, f.totalAnnualCost)) * 100)}% · {short(f.electricityCost)}</span><span><i className="inline-block w-2 h-2 rounded-sm mr-1.5" style={{ background: SAGE }} />Gas {Math.round((f.gasCost / Math.max(1, f.totalAnnualCost)) * 100)}% · {short(f.gasCost)}</span></div>
                        </div>
                      </Card>
                    </div>
                    <button onClick={() => setStep('plan')} className="w-full sm:w-auto h-11 px-5 rounded-full text-white text-sm font-medium flex items-center justify-center gap-2" style={{ background: INK }}>Next: see what to fix first <ArrowRight className="w-4 h-4" /></button>
                  </div>
                )}

                {step !== 'diagnose' && !preview && !session && (
                  <div className="rounded-2xl border border-black/[0.06] bg-white p-6 sm:p-8 max-w-xl">
                    <Stamp name={step === 'plan' ? 'ClipboardList' : step === 'fix' ? 'Wrench' : 'BadgeCheck'} label={step === 'plan' ? 'Plan' : step === 'fix' ? 'Fix' : 'Verify'} tone={step === 'fix' ? 'orange' : 'green'} width={112} />
                    <p className="font-geist text-[22px] leading-snug mt-5">Full insights are free with an account.</p>
                    <p className="text-sm text-primary/60 mt-2">Create a free account to see every fix ranked by payback, the contractors for each one, and to track your bills against a baseline. Your buildings stay saved.</p>
                    <div className="flex flex-wrap gap-2 mt-5">
                      <Link to="/signup" state={{ from: '/dashboard' }} className="h-11 px-5 rounded-full text-white text-sm font-medium inline-flex items-center" style={{ background: INK }}>Create free account</Link>
                      <Link to="/login" state={{ from: '/dashboard' }} className="h-11 px-5 rounded-full border border-black/10 text-sm inline-flex items-center">Log in</Link>
                    </div>
                  </div>
                )}
                {step === 'plan' && (preview || session) && (
                  <div className="space-y-4">
                    <div>
                      <p className="font-geist text-[22px] sm:text-[26px] leading-[1.25] tracking-[-0.01em] max-w-2xl">Start with the fixes that pay back fastest. Tick the ones you want in your plan.</p>
                      <p className="text-sm text-primary/55 mt-2">Ranked by payback. Costs are Civic estimates after typical utility incentives, not contractor quotes.</p>
                    </div>
                    <div className="space-y-2">
                      {actions.map((a, i) => { const on = chosen.includes(a.key); const Icon = a.icon; return (
                        <Card key={a.key} className={`p-4 transition-all ${on ? '' : 'opacity-55'} ${preview ? '' : 'hover:border-black/[0.12]'}`}>
                          <div className="flex items-start gap-3">
                            <button onClick={() => setPicked(on ? chosen.filter((k) => k !== a.key) : [...chosen, a.key])} aria-pressed={on} aria-label={`${on ? 'Remove' : 'Add'} ${a.title}`} className={`mt-0.5 w-6 h-6 rounded-md border grid place-items-center shrink-0 ${on ? 'text-white border-transparent' : 'border-black/20'}`} style={on ? { background: INK } : {}}>{on && <Check className="w-4 h-4" />}</button>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-primary/40">#{i + 1}</span><Icon className="w-4 h-4 text-primary/50" /><p className="font-medium">{a.title}</p><span className="px-2 py-0.5 rounded-full bg-[#C9D1BC]/45 text-primary/75 text-[11px]">{a.rebate}</span></div>
                              <p className="text-sm text-primary/60 mt-1">{a.plain}</p>
                              <div className="grid grid-cols-3 gap-2 mt-3 text-sm">
                                <div><p className="text-[11px] text-primary/45">Saves a year</p><p className="font-geist text-lg tabular-nums" style={{ color: GOOD }}>{fmt(a.save)}</p></div>
                                <div><p className="text-[11px] text-primary/45">Est. cost after incentives</p><p className="font-geist text-lg tabular-nums">{fmt(a.net)}</p></div>
                                <div><p className="text-[11px] text-primary/45">Pays back in</p><p className="font-geist text-lg tabular-nums">{a.payback} years</p></div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ); })}
                    </div>
                    <div className="rounded-2xl p-5 text-white" style={{ background: INK }}>
                      <div className="flex items-center justify-between gap-3"><p className="font-geist-mono text-[10px] uppercase tracking-[0.18em] text-white/55">Your plan · {sel.length} of {actions.length} fixes</p>{sel.length < actions.length && <button onClick={() => setPicked(null)} className="text-[11px] text-white/70 underline underline-offset-4">Select all</button>}</div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                        {[['Saves a year', fmt(plan.save), true], ['Est. cost after incentives', fmt(plan.net), false], ['Pays back in', plan.save ? `${payback.toFixed(1)} years` : '-', false], ['Net gain over 10 years', fmt(plan.save * 10 - plan.net), false]].map(([k, v, hl]: any) => (
                          <div key={k}><p className="text-[11px] text-white/55">{k}</p><p className="font-geist text-[22px] leading-tight tabular-nums mt-1" style={hl ? { color: '#B9E4C2' } : {}}>{v}</p></div>
                        ))}
                      </div>
                      <p className="text-[11px] text-white/55 mt-4">Larger projects can be repaid through the property tax bill with C-PACE. Or pay nothing upfront: with a shared-savings agreement you pay a share of savings only after they show up on the bill.</p>
                      <div className="flex flex-wrap gap-2 mt-4">
                        <Link to="/contact" className="h-9 px-4 rounded-full bg-white text-sm inline-flex items-center gap-1.5" style={{ color: INK }}>Get the plan and baseline, $1,500 to $4,000 <ArrowRight className="w-3.5 h-3.5" /></Link>
                        <Link to="/tools/roi" className="h-9 px-4 rounded-full border border-white/25 text-white text-sm inline-flex items-center">Run the ROI calculator</Link>
                      </div>
                    </div>
                    <button onClick={() => setStep('fix')} className="w-full sm:w-auto h-11 px-5 rounded-full text-white text-sm font-medium flex items-center justify-center gap-2" style={{ background: INK }}>Next: get it done <ArrowRight className="w-4 h-4" /></button>
                  </div>
                )}

                {step === 'fix' && (preview || session) && (
                  <div className="space-y-4">
                    <div>
                      <p className="font-geist text-[22px] sm:text-[26px] leading-[1.25] tracking-[-0.01em] max-w-2xl">Get contractor quotes for each fix in your plan.</p>
                      {isChi ? <p className="text-sm text-primary/55 mt-2"><ShieldCheck className="w-4 h-4 inline -mt-0.5 mr-1" style={{ color: GOOD }} />Always confirm an active license in the <a href={LICENSE_LOOKUP_URL} target="_blank" rel="noopener noreferrer" className="underline">City of Chicago lookup</a> before hiring.</p> : <p className="text-sm text-primary/55 mt-2"><ShieldCheck className="w-4 h-4 inline -mt-0.5 mr-1" style={{ color: GOOD }} />Civic is recruiting licensed contractors in {cityLabel}. Send a request and we match local firms; always confirm an active state or city license before hiring.</p>}
                    </div>
                    {Object.values((sel.length ? sel : actions.slice(0, 2)).reduce((g: Record<string, typeof sel>, a) => { (g[a.category] ||= []).push(a); return g; }, {})).map((group) => {
                      const cat = group[0].category;
                      const title = group.map((a) => a.title).join(' + ');
                      const save = group.reduce((t, a) => t + a.save, 0), net = group.reduce((t, a) => t + a.net, 0);
                      const list = isChi ? CONTRACTOR_DIRECTORY.filter((c) => c.category === cat).slice(0, 3) : [];
                      return (
                        <Card key={cat} className="p-5">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0"><Label>{cat}</Label><p className="font-medium mt-2">{title}</p><p className="text-xs text-primary/55 mt-0.5 tabular-nums">Saves about {fmt(save)} a year · est. {fmt(net)} after incentives</p></div>
                            <button onClick={() => setQuote({ text: quoteRequestText({ building: name, address: building.address, action: title, budget: `about ${fmt(net)} after incentives` }), title: `Request quotes: ${title}` })} className="h-9 px-4 rounded-full text-white text-sm shrink-0" style={{ background: INK }}>Request quotes</button>
                          </div>
                          <ul className="mt-4 divide-y divide-black/[0.06] border-t border-black/[0.06]">
                            {list.map((c) => (
                              <li key={c.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                                <span className="min-w-0"><span className="block truncate">{c.name}</span><span className="block text-xs text-primary/50 truncate">{c.typicalProject}</span></span>
                                <span className="flex items-center gap-3 shrink-0">
                                  <a href={c.link} target="_blank" rel="noopener noreferrer" className="hidden sm:flex text-xs text-primary/55 hover:text-primary items-center gap-1">Website <ExternalLink className="w-3 h-3" /></a>
                                  <button onClick={() => setQuote({ text: quoteRequestText({ building: name, address: building.address, action: title, contractor: c.name, budget: `about ${fmt(net)} after incentives` }), name: c.name, link: c.link, title: `Ask ${c.name} for a quote` })} className="h-8 px-3 rounded-full border border-black/10 text-xs hover:bg-black/5">Ask for a quote</button>
                                </span>
                              </li>
                            ))}
                          </ul>
                        </Card>
                      );
                    })}
                    <p className="text-[11px] text-primary/45">Contractors are listed for convenience. None is a paid Civic partner, and nothing is sent until you send it.</p>
                    <button onClick={() => setStep('verify')} className="w-full sm:w-auto h-11 px-5 rounded-full text-white text-sm font-medium flex items-center justify-center gap-2" style={{ background: INK }}>Next: prove the savings <ArrowRight className="w-4 h-4" /></button>
                  </div>
                )}

                {step === 'verify' && (preview || session) && (
                  <div className="space-y-4">
                    <div>
                      <p className="font-geist text-[22px] sm:text-[26px] leading-[1.25] tracking-[-0.01em] max-w-2xl">Savings only count when they show up on the bill.</p>
                      <p className="text-sm text-primary/55 mt-2">Civic compares each month after the work with the same month before it, adjusted for weather.</p>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3">
                      {[['1', 'Set the baseline', "12 months of bills before the work, or this building's city data."], ['2', 'Do the work', 'Your contractors install the fixes in your plan.'], ['3', 'Check every month', 'Each new bill is compared with the baseline. You see the real savings.']].map(([n, t, d]) => (
                        <Card key={n} className="p-5"><span className="font-geist-mono text-[10px] tracking-[0.18em] text-primary/45">STEP {n}</span><p className="font-medium mt-2">{t}</p><p className="text-sm text-primary/60 mt-1">{d}</p></Card>
                      ))}
                    </div>
                    <div>
                      <BillUpload currentFinancials={base} onRefinedData={setRefined} buildingId={building.id} />
                      {refined && <p className="text-xs mt-2" style={{ color: GOOD }}>Estimates updated from your bills.</p>}
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* right rail */}
          <aside className="border-t lg:border-t-0 lg:border-l border-black/[0.06] p-4 sm:p-5 bg-[#FCFCF8] space-y-4">
            <Label>Building facts</Label>
            <dl className="space-y-2.5 text-sm">
              {[['Address', building.address], ['Type', building.primary_property_type], ['Floor area', num(building.gross_floor_area_buildings_sq_ft) ? `${Number(building.gross_floor_area_buildings_sq_ft).toLocaleString()} sq ft` : ''], ['Year built', building.year_built], ['Energy use', eui > 0 ? `${eui} kBtu per sq ft` : ''], ['ZIP code', String(building.zip_code || '').slice(0, 5)], ['Data year', building.data_year]].filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3"><dt className="text-primary/50">{k}</dt><dd className="text-right">{v}</dd></div>
              ))}
            </dl>
            <div className="rounded-xl border border-black/[0.06] bg-white p-3">
              <Label>How sure are these numbers?</Label>
              <p className="font-medium mt-2 flex items-center gap-2"><span className="flex gap-0.5">{[0, 1, 2].map((i) => <i key={i} className="w-1.5 h-3 rounded-sm" style={{ background: i < (confidence === 'High' ? 3 : confidence === 'Medium' ? 2 : 1) ? INK : 'rgba(8,46,41,0.12)' }} />)}</span>{confidence} confidence</p>
              <p className="text-xs text-primary/55 mt-1">{confidence === 'High' ? 'Based on reported electricity, gas and an ENERGY STAR score.' : confidence === 'Medium' ? 'Based on reported energy use. Upload bills to make it precise.' : 'Little reported data. Upload bills for real numbers.'}</p>
              <button onClick={() => setStep('verify')} className="text-xs underline mt-2">Upload bills</button>
            </div>
            {(() => {
              const spend = f.totalAnnualCost || 0;
              const fit = spend >= 100000 ? 'portfolio' : 'check';
              const opts: [string, string, string, string, string, string, string][] = [
                ['check', 'Fine checker', 'Free', '', isChi ? 'Chicago requires reporting only today. See what a building would owe under New York, Boston or Denver rules.' : `What this building owes under ${cityLabel}'s law, this period and next.`, `/check?city=${cityId}`, 'Check fines'],
                ['portfolio', 'Compliance platform', '$1,800 a year', '', 'Per building: limits, gaps, fines, plans and board reports for every building you manage, across 7 cities.', '/compliance', 'Open compliance'],
                ['fix', 'Upgrades', 'No fee to you', '', 'Licensed contractors quote each fix. They pay Civic 2% on completed projects; owners never pay for introductions.', '/contractors', 'Get quotes'],
              ];
              return (
                <div className="space-y-3">
                  <ComplianceCard building={building} />
                  <div className="flex items-baseline justify-between gap-2"><Label>Your options</Label>{spend > 0 && <span className="text-[11px] text-primary/50">Spends about {fmt(spend)} a year</span>}</div>
                  {opts.map(([k, t, price, was, d, to, cta]) => {
                    const best = k === fit;
                    return (
                      <div key={k} className={`rounded-xl p-4 ${best ? 'text-white' : 'border border-black/[0.06] bg-white'}`} style={best ? { background: INK } : {}}>
                        <div className="flex items-center justify-between gap-2"><p className={`font-geist-mono text-[10px] uppercase tracking-[0.18em] ${best ? 'text-white/55' : 'text-primary/45'}`}>{t}</p>{best && <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: '#C9D1BC', color: INK }}>Best fit</span>}</div>
                        <p className="font-geist text-lg leading-snug mt-1.5">{price}</p>
                        {was && <p className={`text-[11px] ${best ? 'text-white/50' : 'text-primary/45'}`}><span className="line-through">{was}</span> pilot price</p>}
                        <p className={`text-xs mt-2 ${best ? 'text-white/65' : 'text-primary/55'}`}>{d}</p>
                        <Link to={to} className={`inline-flex mt-3 h-9 px-4 rounded-full text-sm items-center gap-1.5 ${best ? 'bg-white' : 'text-white'}`} style={best ? { color: INK } : { background: INK }}>{cta} <ArrowRight className="w-3.5 h-3.5" /></Link>
                      </div>
                    );
                  })}
                  <div className="rounded-xl border border-black/[0.06] bg-white p-4">
                    <Label>Free with your account</Label>
                    <ul className="mt-2 space-y-1.5 text-sm">
                      {[[`/report/building/${building.id}`, 'Print the data sheet'], [`/building/${building.id}`, 'Full profile, scores and scenarios'], ['/compare', 'Compare up to 4 buildings'], ['/tools/roi', 'Retrofit ROI calculator']].map(([to, l]) => (
                        <li key={l}><Link to={to} className="flex items-center justify-between gap-2 text-primary/75 hover:text-primary">{l}<ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-50" /></Link></li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })()}
            <p className="text-[11px] text-primary/45">Figures are estimates from {cityLabel} public benchmarking data and typical commercial energy rates for the city. <Link to="/methodology" className="underline">How we estimate</Link>.</p>
          </aside>
        </div>
      </div>
      {!preview && quote && <QuoteRequest text={quote.text} contractorName={quote.name} contractorLink={quote.link} title={quote.title} subject={quote.subject} shareOnly={quote.shareOnly} onClose={() => setQuote(null)} />}
    </div>
  );
}

export default BuildingDashboard;
