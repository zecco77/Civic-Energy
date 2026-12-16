import { useEffect, useMemo, useState, ReactNode } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { PageHero, INK, ACCENT, SAGE, PAPER, BrandPage } from '../brand';
import { RAIL, Head, Pill, Photo, Chip } from '../HomeSections';
import { AppPage, AppHeader, Panel, Stat, SmallBtn, inputCls, Toast, useSession, GOOD, Tag } from '../intel/ui';
import { BrandSelect } from '../Select';
import { addRecord, listRecords, updateRecord, deleteRecord, isPermissionError } from '../../lib/backend';
import { CITIES, City, CityId, cityById, CBuilding, assess, Assessment, MEASURES, MEASURE_NOTE, withMeasures, planCost, SAMPLE, money, num, parseCsv, CSV_TEMPLATE, PRICES, RATES, smallestPlan, daysUntil, nextDate, periodYears } from '../../lib/cities';
import { sourcesFor, Hit } from '../../lib/finder';
import { ArrowRight, Search, Loader2, Download, UploadCloud, Plus, Trash2, FileText, AlertTriangle, CheckCircle2, Calendar, ExternalLink, X } from '../../icons';

const STAGE_TONE: Record<string, { bg: string; fg: string }> = {
  Fining: { bg: ACCENT, fg: '#fff' }, Deadline: { bg: '#F3C89A', fg: INK }, Watch: { bg: SAGE, fg: INK }, 'Test bench': { bg: 'rgba(8,46,41,.08)', fg: INK },
};
export function StagePill({ stage }: { stage: string }) {
  const t = STAGE_TONE[stage] || STAGE_TONE.Watch;
  return <span className="inline-flex items-center rounded-full px-2.5 py-1 font-geist-mono text-[10px] uppercase tracking-[0.14em]" style={{ background: t.bg, color: t.fg }}>{stage}</span>;
}
const sorted = [...CITIES].sort((a, b) => a.order - b.order);
const fmtDate = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const nextDeadline = (c: City) => c.deadlines.find((d) => d.date >= new Date().toISOString().slice(0, 10)) || c.deadlines[c.deadlines.length - 1];

/* ================= /cities: every market on one page ================= */
export function CitiesHub() {
  return (
    <BrandPage>
      <PageHero eyebrow="Cities · Building performance laws" title={<>Every building under its city's limit.</>}
        lead="Seven cities, one platform. Civic knows each city's limits, fines and deadlines, so a manager sees every building's gap and the plan to close it in one place."
        photo={['./river.jpg', '50% 55%']} cardTitle="Cities on Civic" facts={sorted.slice(0, 5).map((c) => `${c.name}: ${c.short}`)}>
        <Pill to="/check">Check a building</Pill><Pill to="/compliance" light>Open compliance</Pill>
      </PageHero>

      <section className="border-b border-primary/10">
        <div className={RAIL}>
          <Head a="Markets" b="Where fines apply" title="Seven cities, one set of tools." lead="Ordered by where Civic helps most today: cities that fine now, then cities with a near deadline, then cities to watch." />
          <div className="grid md:grid-cols-2 lg:grid-cols-3 border-t border-primary/10">
            {sorted.map((c, i) => (
              <Link key={c.id} to={`/cities/${c.id}`} className="group border-b border-primary/10 md:[&:nth-child(odd)]:border-r lg:[&:nth-child(odd)]:border-r-0 lg:[&:not(:nth-child(3n))]:border-r border-primary/10">
                <Photo src={c.img} pos={c.pos} className="aspect-[16/10]">
                  <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(8,46,41,0) 35%, rgba(8,46,41,0.55) 100%)' }} />
                  <div className="absolute left-4 top-4"><StagePill stage={c.stage} /></div>
                  <div className="absolute left-4 right-4 bottom-4 text-white">
                    <p className="font-geist-mono text-[10.5px] uppercase tracking-[0.16em] text-white/75">{c.law}</p>
                    <p className="font-geist text-2xl tracking-tight mt-1">{c.name}</p>
                  </div>
                </Photo>
                <div className="p-5 md:p-6">
                  <p className="text-sm text-primary/70 leading-relaxed">{c.penalty}.</p>
                  <div className="mt-4 flex items-center justify-between text-xs text-primary/55">
                    <span className="inline-flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{fmtDate(nextDeadline(c).date)}</span>
                    <span className="inline-flex items-center gap-1 font-geist-mono uppercase tracking-[0.14em] text-[10.5px] group-hover:text-primary">Open <ArrowRight className="w-3 h-3" /></span>
                  </div>
                </div>
              </Link>
            ))}
            <Link to="/check" className="group p-6 md:p-8 border-b border-primary/10 md:border-r lg:border-r border-primary/10 flex flex-col justify-between min-h-[260px]" style={{ background: SAGE }}>
              <p className="font-geist text-[26px] tracking-tight leading-snug">Check what one building would owe, free.</p>
              <span className="inline-flex items-center gap-1 font-geist-mono text-[10.5px] uppercase tracking-[0.14em]">Fine checker <ArrowRight className="w-3 h-3" /></span>
            </Link>
            <Link to="/compliance" className="group p-6 md:p-8 border-b border-primary/10 flex flex-col justify-between min-h-[260px] text-white" style={{ background: INK }}>
              <p className="font-geist text-[26px] tracking-tight leading-snug">See a sample portfolio across six cities.</p>
              <span className="inline-flex items-center gap-1 font-geist-mono text-[10.5px] uppercase tracking-[0.14em] text-white/70 group-hover:text-white">Open compliance <ArrowRight className="w-3 h-3" /></span>
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-primary/10">
        <div className={RAIL}>
          <Head a="Compare" b="Side by side" title="What each law asks for." />
          <div className="px-4 md:px-12 pb-16 overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead><tr className="text-left font-geist-mono text-[10.5px] uppercase tracking-[0.14em] text-primary/50 border-b border-primary/15">
                <th className="py-3 pr-4">City and law</th><th className="py-3 pr-4">Measures</th><th className="py-3 pr-4">Who is covered</th><th className="py-3 pr-4">Penalty</th><th className="py-3">Next date</th></tr></thead>
              <tbody>{sorted.map((c) => (
                <tr key={c.id} className="border-b border-primary/10 align-top">
                  <td className="py-4 pr-4"><Link to={`/cities/${c.id}`} className="font-medium hover:underline">{c.name}</Link><p className="text-xs text-primary/50 mt-0.5">{c.law}</p></td>
                  <td className="py-4 pr-4 text-primary/70">{c.metric === 'emissions' ? 'Carbon per sq ft' : c.metric === 'eui' ? 'Energy per sq ft' : c.metric === 'score' ? 'ENERGY STAR score' : 'Reporting only'}</td>
                  <td className="py-4 pr-4 text-primary/70">{c.covered}</td>
                  <td className="py-4 pr-4 text-primary/70">{c.penalty}</td>
                  <td className="py-4 text-primary/70 whitespace-nowrap">{fmtDate(nextDeadline(c).date)}<p className="text-xs text-primary/45 whitespace-normal">{nextDeadline(c).label}</p></td>
                </tr>))}</tbody>
            </table>
          </div>
        </div>
      </section>
    </BrandPage>
  );
}

/* ================= /cities/:id ================= */
export function CityDetail() {
  const { id = 'nyc' } = useParams();
  const c = cityById(id) || CITIES[0];
  const nd = nextDeadline(c);
  return (
    <BrandPage>
      <PageHero eyebrow={`${c.short} · ${c.name}`} title={c.law} lead={c.why} photo={[c.img, c.pos]} cardTitle={`${c.name} at a glance`}
        facts={[c.covered, c.penalty, c.buildings, `Next: ${nd.label}, ${fmtDate(nd.date)}`]}>
        <Pill to={`/check?city=${c.id}`}>Check a building</Pill><Pill to="/cities" light>All cities</Pill>
      </PageHero>

      <section className="border-b border-primary/10">
        <div className={`${RAIL} grid lg:grid-cols-[1fr_1.1fr]`}>
          <div className="px-6 md:px-12 py-14 lg:border-r border-primary/10">
            <Chip a="Rules" b="How the fine works" />
            <h2 className="font-geist text-[30px] md:text-[40px] tracking-[-0.03em] leading-[1.05] mt-6">{c.metric === 'emissions' ? 'Carbon over the limit, times the rate.' : c.metric === 'eui' ? 'Energy over your target, times the rate.' : c.metric === 'score' ? 'Miss the score, owe up to $10 per sq ft.' : 'Report every year. No fine for performance.'}</h2>
            <p className="text-primary/60 mt-5 leading-relaxed">{c.penalty}. Covered: {c.covered.toLowerCase()}.</p>
            <ul className="mt-6 space-y-3">{c.notes.map((n) => <li key={n} className="flex gap-3 text-sm text-primary/70"><span className="w-1.5 h-1.5 rounded-full mt-2 shrink-0" style={{ background: ACCENT }} />{n}</li>)}</ul>
            <p className="font-geist-mono text-[10.5px] uppercase tracking-[0.16em] text-primary/50 mt-10">Key dates</p>
            <ol className="mt-3 border-l border-dashed border-primary/25">{c.deadlines.map((d) => (
              <li key={d.date + d.label} className="pl-5 pb-4 relative"><span className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full" style={{ background: d.date >= new Date().toISOString().slice(0, 10) ? ACCENT : SAGE }} />
                <p className="text-sm font-medium">{fmtDate(d.date)}</p><p className="text-sm text-primary/60">{d.label}</p></li>))}</ol>
          </div>
          <div className="px-6 md:px-12 py-14">
            {c.metric === 'emissions' ? (<>
              <Chip a="Limits" b="kgCO2e per sq ft a year" />
              <table className="w-full text-sm mt-6"><thead><tr className="text-left font-geist-mono text-[10.5px] uppercase tracking-[0.14em] text-primary/50 border-b border-primary/15"><th className="py-2.5">Building type</th><th className="py-2.5 text-right">{c.periods[0]}</th><th className="py-2.5 text-right">{c.periods[1]}</th></tr></thead>
                <tbody>{c.types.map((t) => <tr key={t.key} className="border-b border-primary/10"><td className="py-2.5">{t.label}</td><td className="py-2.5 text-right tabular-nums">{t.limits[0].toFixed(2)}</td><td className="py-2.5 text-right tabular-nums font-medium">{t.limits[1].toFixed(2)}</td></tr>)}</tbody></table>
              <p className="text-xs text-primary/45 mt-3">The second period cuts most limits by 40% to 60%.</p>
            </>) : (<>
              <Chip a="Your target" b="Set building by building" />
              <p className="text-primary/65 mt-6 leading-relaxed">{c.metric === 'score' ? 'Each property type has a minimum ENERGY STAR score. Buildings below it must cut energy use by 20% or pay a penalty scaled to how far they got.' : c.metric === 'eui' ? 'The city or state assigns each building an energy use target in kBtu per sq ft. Civic compares your measured use against it and prices the gap.' : 'Chicago publishes every large building\'s energy data. Civic turns it into a ranked plan and savings, ready if a standard passes.'}</p>
              {c.id === 'chicago' && <div className="mt-6"><Pill to="/search">Search Chicago buildings</Pill></div>}
            </>)}
            <p className="font-geist-mono text-[10.5px] uppercase tracking-[0.16em] text-primary/50 mt-10">Sources</p>
            <ul className="mt-3 space-y-2">{c.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm hover:underline">{s.label}<ExternalLink className="w-3 h-3 opacity-50" /></a></li>)}</ul>
          </div>
        </div>
      </section>

      <section className="border-b border-primary/10">
        <div className={RAIL}>
          <Head a="Fine checker" b={c.name} title={`Check a ${c.name} building.`} lead="Enter last year's floor area and energy use from the utility bills or your benchmarking report." />
          <div className="px-4 md:px-12 pb-16"><FineChecker fixedCity={c.id} /></div>
        </div>
      </section>
    </BrandPage>
  );
}

/* ================= Fine checker (shared) ================= */
/* Example numbers to start from: the city's sample building, or a typical 80,000 sq ft building where there is none (St. Louis). */
const starter = (city: CityId): CBuilding => {
  const s = SAMPLE.find((x) => x.city === city);
  return s ? { ...s, id: undefined, name: '' } : { ...blank(city), sqft: 80000, kwh: 1100000, therms: 40000 };
};
const blank = (city: CityId): CBuilding => ({ name: '', address: '', city, type: cityById(city)!.types[0].key, sqft: 0, kwh: 0, therms: 0, oilGal: 0, steamKbtu: 0 });

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/55">{label}</span><div className="mt-1.5">{children}</div>{hint && <span className="text-[11px] text-primary/40 mt-1 block">{hint}</span>}</label>;
}
const numIn = (v: number | undefined, set: (n: number | undefined) => void, ph = '0') => (
  <input type="number" inputMode="decimal" min={0} className={`${inputCls} w-full tabular-nums`} placeholder={ph} value={v ? v : ''} onChange={(e) => set(e.target.value === '' ? undefined : +e.target.value)} />
);

/* The building name box searches every database Civic can read and fills the form from the pick. */
type SrcState = 'idle' | 'busy' | 'done' | 'fail';
function BuildingFinder({ value, onText, onPick, prefer }: { value: string; onText: (v: string) => void; onPick: (h: Hit) => void; prefer?: CityId }) {
  const srcs = useMemo(() => sourcesFor(prefer), [prefer]);
  const SOURCES = srcs.map(([s]) => s);
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<Hit[]>([]);
  const [st, setSt] = useState<Record<string, SrcState>>({});
  const [hi, setHi] = useState(0);
  const typed = useState(false);
  useEffect(() => {
    const q = value.trim();
    if (!typed[0] || q.length < 3) { setHits([]); setSt({}); return; }
    let live = true;
    const t = setTimeout(() => {
      setHits([]); setHi(0);
      const run = (src: string, fn: (q: string) => Promise<Hit[]>) => {
        setSt((x) => ({ ...x, [src]: 'busy' }));
        fn(q).then((h) => { if (!live) return; setHits((x) => [...x.filter((y) => y.source !== src), ...h].sort((a, b) => SOURCES.indexOf(a.source) - SOURCES.indexOf(b.source))); setSt((x) => ({ ...x, [src]: 'done' })); })
          .catch(() => live && setSt((x) => ({ ...x, [src]: 'fail' })));
      };
      srcs.forEach(([src, fn]) => run(src, fn));
    }, 350);
    return () => { live = false; clearTimeout(t); };
  }, [value, srcs]);
  const pick = (h: Hit) => { onPick(h); setOpen(false); typed[1](false); };
  const busy = Object.values(st).some((v) => v === 'busy');
  return (
    <div className="relative">
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-primary/35" />
        <input className={`${inputCls} w-full pl-9`} placeholder="Search by name or address" value={value} role="combobox" aria-expanded={open && value.trim().length >= 3} aria-autocomplete="list"
          onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(e) => { typed[1](true); setOpen(true); onText(e.target.value); }}
          onKeyDown={(e) => { if (!hits.length) return; if (e.key === 'ArrowDown') { e.preventDefault(); setHi((hi + 1) % hits.length); } if (e.key === 'ArrowUp') { e.preventDefault(); setHi((hi - 1 + hits.length) % hits.length); } if (e.key === 'Enter') { e.preventDefault(); pick(hits[hi]); } if (e.key === 'Escape') setOpen(false); }} />
        {busy && <Loader2 className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-primary/40" />}
      </div>
      {open && typed[0] && value.trim().length >= 3 && (
        <div role="listbox" className="absolute z-40 left-0 right-0 sm:right-auto sm:w-[min(560px,90vw)] mt-1.5 rounded-2xl bg-white border border-primary/10 shadow-[0_20px_50px_rgba(8,46,41,0.18)] overflow-hidden">
          <div className="max-h-80 overflow-y-auto">
            {SOURCES.map((src) => {
              const list = hits.filter((h) => h.source === src);
              if (!list.length) return null;
              return (
                <div key={src}>
                  <p className="px-4 pt-3 pb-1 font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/45">{src}</p>
                  {list.map((h) => { const k = hits.indexOf(h); return (
                    <button key={h.key} type="button" role="option" aria-selected={k === hi} onMouseDown={(e) => { e.preventDefault(); pick(h); }} onMouseEnter={() => setHi(k)} className={`w-full text-left px-4 py-2.5 ${k === hi ? 'bg-primary/[0.05]' : ''}`}>
                      <span className="block text-sm font-medium truncate">{h.label}</span>
                      <span className="block text-xs text-primary/50 truncate">{h.sub}{h.year ? ` · ${h.year} data` : ''}</span>
                    </button>); })}
                </div>
              );
            })}
            {!busy && !hits.length && <p className="px-4 py-4 text-sm text-primary/55">No match in Civic's databases. Keep typing a name, or enter the numbers yourself.</p>}
          </div>
          <div className="px-4 py-2.5 border-t border-primary/10 text-[11px] text-primary/45 space-y-0.5">
            <p>{busy ? 'Searching ' : 'Searched '}your buildings and public data for New York, Boston, Seattle, Denver, DC and Chicago. St. Louis does not publish building data; enter its numbers from your report.</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function BuildingForm({ b, set, fixedCity }: { b: CBuilding; set: (b: CBuilding) => void; fixedCity?: CityId }) {
  const c = cityById(b.city)!;
  const up = (p: Partial<CBuilding>) => set({ ...b, ...p });
  const [from, setFrom] = useState<string | null>(null);
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <Field label="Building name or address"><BuildingFinder prefer={b.city} value={b.name} onText={(v) => { up({ name: v }); setFrom(null); }} onPick={(h) => {
        const city = h.fill.city || b.city;
        set({ ...blank(city), ...h.fill, city } as CBuilding); setFrom(`${h.source}${h.year ? `, ${h.year}` : ''}`);
      }} /></Field>
      {!fixedCity ? (
        <Field label="City"><BrandSelect aria-label="City" value={b.city} onChange={(e) => { const id = e.target.value as CityId; set({ ...b, city: id, type: cityById(id)!.types[0].key }); }} className={`${inputCls} w-full`}>{sorted.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.short})</option>)}</BrandSelect></Field>
      ) : <Field label="Address (optional)"><input className={`${inputCls} w-full`} value={b.address || ''} onChange={(e) => up({ address: e.target.value })} /></Field>}
      <Field label="Building type"><BrandSelect aria-label="Building type" value={b.type} onChange={(e) => up({ type: e.target.value })} className={`${inputCls} w-full`}>{c.types.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</BrandSelect></Field>
      <Field label="Gross floor area (sq ft)">{numIn(b.sqft, (n) => up({ sqft: n || 0 }), `${c.minSf.toLocaleString()} or more`)}</Field>
      <Field label="Electricity (kWh a year)">{numIn(b.kwh, (n) => up({ kwh: n || 0 }))}</Field>
      <Field label="Natural gas (therms a year)">{numIn(b.therms, (n) => up({ therms: n || 0 }))}</Field>
      <Field label="Heating oil (gallons a year)">{numIn(b.oilGal, (n) => up({ oilGal: n || 0 }))}</Field>
      <Field label="District steam (kBtu a year)">{numIn(b.steamKbtu, (n) => up({ steamKbtu: n || 0 }))}</Field>
      {c.metric === 'eui' && (<>
        <Field label={`Target EUI, ${c.periods[0]}`} hint="kBtu per sq ft, from your city or state notice">{numIn(b.targetEui, (n) => up({ targetEui: n }))}</Field>
        <Field label={`Target EUI, ${c.periods[1]}`} hint="Leave blank to use the same target">{numIn(b.targetEui2, (n) => up({ targetEui2: n }))}</Field>
        {c.id === 'wa' && <label className="sm:col-span-2 flex items-center gap-2.5 text-sm"><input type="checkbox" checked={!!b.plan} onChange={(e) => up({ plan: e.target.checked })} className="w-4 h-4 accent-[#082E29]" />An approved mitigation plan is in place</label>}
      </>)}
      {c.metric === 'score' && (<>
        <Field label="ENERGY STAR score">{numIn(b.score, (n) => up({ score: n }))}</Field>
        <Field label="Standard for this type" hint="From the DC standard table">{numIn(b.standard, (n) => up({ standard: n }))}</Field>
        <Field label="Energy use cut since baseline (%)" hint="20% meets the performance pathway">{numIn(b.reductionPct, (n) => up({ reductionPct: n }))}</Field>
      </>)}
      {from && <p className="sm:col-span-2 text-xs rounded-xl px-3 py-2" style={{ background: '#E8EEDF', color: '#355E3B' }}>Filled from {from}. Check the numbers against your bills before you rely on them.</p>}
    </div>
  );
}

export function Result({ a, b }: { a: Assessment; b: CBuilding }) {
  const c = a.city;
  const small = b.sqft > 0 && b.sqft < c.minSf;
  return (
    <div>
      {small && <p className="text-sm rounded-xl px-4 py-3 mb-4" style={{ background: '#FFF1E3', color: '#A34B00' }}>At {num(b.sqft)} sq ft this building may be below {c.name}'s threshold ({c.covered.toLowerCase()}).</p>}
      <div className="grid sm:grid-cols-2 gap-3">
        {a.periods.map((p, i) => (
          <div key={i} className="rounded-2xl border border-primary/10 bg-white p-5">
            <div className="flex items-center justify-between"><p className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">{p.label}</p>
              {p.note && !p.fine && !p.limit ? null : p.ok ? <span className="inline-flex items-center gap-1 text-xs" style={{ color: GOOD }}><CheckCircle2 className="w-3.5 h-3.5" />Under</span> : <span className="inline-flex items-center gap-1 text-xs" style={{ color: ACCENT }}><AlertTriangle className="w-3.5 h-3.5" />Over</span>}</div>
            <p className="font-geist text-[34px] tracking-[-0.03em] mt-2" style={{ color: p.fine > 0 ? ACCENT : INK }}>{money(p.fine)}<span className="text-sm text-primary/45 ml-1.5">{p.per === 'cycle' ? 'per cycle' : 'a year'}</span></p>
            {p.limit > 0 && <p className="text-xs text-primary/55 mt-1 tabular-nums">{c.metric === 'emissions' ? `${num(p.actual, 1)} t vs limit ${num(p.limit, 1)} t` : c.metric === 'score' ? `Score ${p.actual} vs standard ${p.limit}` : `${num(p.actual, 1)} vs target ${num(p.limit, 1)} kBtu/sf`}</p>}
            {p.note && <p className="text-xs text-primary/50 mt-1">{p.note}</p>}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-4 mt-5">
        <Stat label="Energy use" value={`${num(a.eui, 1)}`} sub="kBtu per sq ft" />
        <Stat label="Emissions" value={a.tons ? num(a.tons, 0) : '·'} sub={a.tons ? 'tCO2e a year' : 'Not measured here'} />
        <Stat label="Energy bill" value={money(a.energyCost)} sub="At typical rates" />
      </div>
    </div>
  );
}

export function FineChecker({ fixedCity, initialCity }: { fixedCity?: CityId; initialCity?: CityId }) {
  const city = fixedCity || initialCity || 'nyc';
  const [b, setB] = useState<CBuilding>(() => starter(city));
  useEffect(() => { if (!fixedCity && initialCity && b.city !== initialCity) setB(starter(initialCity)); }, [initialCity]);
  const a = useMemo(() => assess(b), [b]);
  const session = useSession();
  const nav = useNavigate();
  const [toast, setToast] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(false), [b]);
  const save = async (measures: string[] = []) => {
    if (!session) { nav('/login'); return; }
    try { await addRecord('compliance', { ...b, measures, name: b.name || `${cityById(b.city)!.name} building`, status: 'active' }); setSaved(true); setToast(measures.length ? 'Saved with the plan. Open compliance to adjust it.' : 'Saved to your compliance dashboard.'); }
    catch (e) { setToast(isPermissionError(e) ? 'Saving is blocked by the database rules. Ask the site owner to deploy the latest rules.' : 'Could not save. Try again.'); }
  };
  return (
    <div className="grid lg:grid-cols-[1fr_1fr] gap-5">
      <Panel title="Your building" note="Example numbers are filled in. Replace them with yours." right={<button type="button" onClick={() => setB(blank(b.city))} className="text-xs text-primary/55 hover:text-primary">Clear</button>}>
        <BuildingForm b={b} set={setB} fixedCity={fixedCity} />
      </Panel>
      <Panel title={`Result · ${cityById(b.city)!.law}`} right={<SmallBtn onClick={() => save()}><Plus className="w-3.5 h-3.5" />Save</SmallBtn>}>
        <Result a={a} b={b} />
        <p className="text-[11px] text-primary/45 mt-5 leading-relaxed">An estimate from the city's published rules, not a filing. Energy priced at typical {cityById(b.city)!.name} commercial rates: ${RATES[b.city].kwh}/kWh and ${RATES[b.city].therm}/therm.</p>
        <Link to={`/cities/${b.city}`} className="inline-flex items-center gap-1 text-xs mt-2 hover:underline">How {cityById(b.city)!.name} sets this <ArrowRight className="w-3 h-3" /></Link>
      </Panel>
      <NextSteps b={b} onSave={save} saved={saved} />
      <Toast msg={toast} onClose={() => setToast(null)} />
    </div>
  );
}

/* What to do next, built on B=MAP: Motivation (what is at stake), Ability (the smallest step that works),
   Prompt (one clear action now), plus a few questions that make a manager think before the board does. */
type State = 'none' | 'input' | 'over' | 'cliff' | 'safe';
export function NextSteps({ b, onSave, saved }: { b: CBuilding; onSave?: (measures: string[]) => void; saved?: boolean }) {
  const a = assess(b), c = a.city, [p0, p1] = a.periods;
  const needInput = (c.metric === 'eui' && !b.targetEui) || (c.metric === 'score' && (b.score == null || b.standard == null));
  const state: State = !b.sqft ? 'input' : c.metric === 'none' ? 'none' : needInput ? 'input' : !p0.ok ? 'over' : !p1.ok ? 'cliff' : 'safe';
  const plan = useMemo(() => (state === 'over' || state === 'cliff') && c.metric !== 'score' ? smallestPlan(b) : null, [b, state]);
  const after = plan ? assess(withMeasures(b, plan.keys)) : null;
  const saving = after ? (p1.fine - after.periods[1].fine) + (a.energyCost - after.energyCost) : 0;
  const nd = nextDate(c);
  const days = nd ? daysUntil(nd.date) : null;
  const yrs = periodYears(c);
  const unit = c.metric === 'emissions' ? 't' : 'kBtu/sf';
  const headroomPct = p1.limit > 0 && c.metric !== 'score' ? Math.round(((p1.limit - p1.actual) / p1.limit) * 100) : null;
  const tone = { over: ['#FFF1E3', '#A34B00', ACCENT], cliff: ['#FFF1E3', '#A34B00', ACCENT], safe: ['#E8EEDF', '#355E3B', GOOD], none: ['rgba(8,46,41,.05)', INK, INK], input: ['rgba(8,46,41,.05)', INK, INK] }[state];
  const yr = (l: string) => l.match(/\d{4}/)?.[0];
  const from = (l: string) => yr(l) ? `from ${yr(l)}` : `in the ${l.toLowerCase()}`;
  const nowTxt = c.id === 'denver' ? `Over its ${p0.label}` : 'Over the limit now';
  const verdict = {
    over: [`${nowTxt}. About ${money(p0.fine)} a year until it is fixed.`, p1.fine > p0.fine ? `And ${money(p1.fine)} a year ${from(p1.label)}, when the limit tightens.` : 'Fixing it now also protects the next period.'],
    cliff: [`Under the limit today. ${from(p1.label).replace(/^f/, 'F')}, about ${money(p1.fine)} a year.`, `${p1.label} is the cliff. Planning, quotes and financing usually take 12 to 24 months.`],
    safe: [`Under both limits${headroomPct != null ? `, with ${headroomPct}% headroom ${yr(p1.label) ? 'in ' + yr(p1.label) : 'for the next cycle'}` : ''}.`, headroomPct != null ? `A ${Math.max(1, headroomPct)}% rise in energy use would put it over. Protect the margin.` : 'Keep it that way: track use every year.'],
    none: [`No fine in ${c.name} today. The money is in the energy bill.`, `About ${money(a.energyCost)} a year at typical rates. Cities like New York and Boston already fine buildings like this.`],
    input: [b.sqft ? (c.metric === 'score' ? 'Add the ENERGY STAR score and standard to see the fine.' : `Add the target from your ${c.name} notice to see the fine.`) : 'Find the building or enter its floor area to start.', c.metric === 'eui' ? (c.id === 'stl' ? 'St. Louis sets a standard EUI for each property type in its city table. Enter the one for this building.' : 'Targets are set building by building. Searching the building fills it in where the city publishes it.') : 'The fine depends on those numbers, so the rest stays blank until then.'],
  }[state];
  const questions: string[] = {
    over: ['Which of these fixes can ride on equipment you already plan to replace?', 'Has the board seen the yearly number, and who owns the decision?', c.id === 'nyc' ? 'Who will certify the next filing, and is the data ready by May 1?' : 'Is your benchmarking data verified for the next report?'],
    cliff: [`If nothing changes, the board pays ${money(p1.fine * yrs)} over ${yrs === 1 ? 'a year' : yrs + ' years'}. Is that in the capital plan?`, 'When is the boiler, chiller or roof due? Replacing it with the efficient option then costs far less.', 'Is the building on PACE or other financing lists, so work can start before the limit?'],
    safe: ['What would push the building over: a new tenant, longer hours, a data center?', 'Is the next year\'s data verified and filed on time?', 'Could the margin be sold as a selling point to buyers or lenders?'],
    none: [`Would this building pass New York's 2030 limits? Run it through the checker.`, 'Which upgrades pay back on the energy bill alone?', 'Is a performance standard being discussed by your city council?'],
    input: ['Where is the city\'s letter or portal page with the target?', 'Who on the team has the benchmarking login?', 'Do you have the last 12 months of utility bills?'],
  }[state];
  const tiles: [string, string, string, boolean][] = [];
  if (state === 'over' || state === 'cliff') tiles.push(['At stake', money(p1.fine * yrs), `${p1.label}, if nothing changes`, true]);
  if (state === 'safe' && headroomPct != null) tiles.push(['Headroom', `${num(p1.limit - p1.actual, c.metric === 'emissions' ? 0 : 1)} ${unit}`, `${headroomPct}% below the ${yr(p1.label) || 'next'} limit`, false]);
  if ((state === 'over' || state === 'cliff') && c.metric !== 'score') tiles.push(['Gap to close', `${num(p1.over, c.metric === 'emissions' ? 0 : 1)} ${unit}`, `${Math.round((p1.over / Math.max(1e-9, p1.actual)) * 100)}% of current ${c.metric === 'emissions' ? 'emissions' : 'energy use'}`, false]);
  if (state === 'none') tiles.push(['Energy bill', money(a.energyCost), 'A year at typical rates', false]);
  if (nd && days != null) tiles.push(['Next date', `${days} days`, nd.label, days < 120]);
  return (
    <section className="lg:col-span-2 rounded-2xl border border-primary/10 bg-white/70 overflow-hidden">
      <div className="px-5 md:px-7 py-5 flex items-start gap-3" style={{ background: tone[0] }}>
        <span className="w-2.5 h-2.5 rounded-full mt-2 shrink-0" style={{ background: tone[2] }} />
        <div><p className="font-geist text-[20px] md:text-[24px] tracking-tight leading-snug" style={{ color: tone[1] }}>{verdict[0]}</p><p className="text-sm mt-1" style={{ color: tone[1], opacity: 0.8 }}>{verdict[1]}</p></div>
      </div>
      {tiles.length > 0 && <div className="grid grid-cols-1 sm:grid-cols-3 border-b border-primary/10">{tiles.map(([l, v, sub, hot], i) => (
        <div key={l} className={`px-5 md:px-7 py-5 ${i < tiles.length - 1 ? 'sm:border-r border-b sm:border-b-0 border-primary/10' : ''}`}>
          <p className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">{l}</p>
          <p className="font-geist text-[28px] tracking-tight mt-1" style={{ color: hot ? ACCENT : INK }}>{v}</p>
          <p className="text-xs text-primary/55">{sub}</p>
        </div>))}</div>}
      <div className="grid lg:grid-cols-[1.25fr_1fr]">
        <div className="px-5 md:px-7 py-6 lg:border-r border-primary/10">
          <p className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">{plan ? (plan.closes ? 'The smallest plan that gets it under' : 'The best these upgrades can do') : state === 'safe' ? 'Keep the margin' : state === 'none' ? 'Where the bill comes down' : 'To get a number'}</p>
          {plan && plan.keys.length > 0 ? (<>
            <ol className="mt-3 space-y-2">{plan.keys.map((k, i) => { const m = MEASURES.find((x) => x.key === k)!; return (
              <li key={k} className="flex items-start gap-3 rounded-xl border border-primary/10 bg-white p-3">
                <span className="w-6 h-6 rounded-full grid place-items-center text-[11px] font-medium shrink-0" style={{ background: SAGE }}>{i + 1}</span>
                <span className="flex-1"><span className="text-sm font-medium block">{m.label}</span><span className="text-xs text-primary/55">{m.note}</span></span>
                <span className="text-xs tabular-nums text-primary/60 whitespace-nowrap">{money(m.costSf * b.sqft)}</span>
              </li>); })}</ol>
            <p className="text-sm mt-4">{plan.closes ? <>Total about <b>{money(plan.cost)}</b>. It saves about <b>{money(saving)}</b> a year in fines and energy{saving > 0 ? <>, paying back in about <b>{(plan.cost / saving).toFixed(1)} years</b></> : ''}.</> : <>Even all of these leave {money(after!.periods[1].fine)} a year. Plan for deeper work, or budget the balance.</>}</p>
            <p className="text-[11px] text-primary/45 mt-2">{MEASURE_NOTE}</p>
          </>) : state === 'safe' ? <ul className="mt-3 space-y-2 text-sm text-primary/75"><li>Check energy use every year against the {yr(p1.label) || 'next'} limit.</li><li>Do the cheapest fix first: a retro-commissioning tune-up, about {money(0.3 * b.sqft)}, usually cuts 5 to 10% and widens the margin.</li><li>File on time. A missed report is fined even when the building is under.</li></ul>
          : state === 'none' ? <ul className="mt-3 space-y-2 text-sm text-primary/75"><li>A tune-up (about {money(0.3 * b.sqft)}) and LED lighting usually pay back in two to three years.</li><li>Run the same building through New York's rules to see how it would fare under a standard.</li></ul>
          : <p className="mt-3 text-sm text-primary/70">{c.metric === 'eui' ? `Fill in the target EUI above. ${c.name} publishes it on the owner's notice and portal.` : c.metric === 'score' ? 'Fill in the ENERGY STAR score, the standard for the property type and the energy cut since the baseline.' : 'Search the building by name or address, or enter its floor area and energy use.'}</p>}
        </div>
        <div className="px-5 md:px-7 py-6">
          <p className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">Before the board asks</p>
          <ul className="mt-3 space-y-2.5">{questions.map((q) => <li key={q} className="flex gap-2.5 text-sm text-primary/75"><span className="text-primary/35 mt-0.5">?</span>{q}</li>)}</ul>
          <div className="mt-6 flex flex-wrap gap-2">
            {onSave && (saved ? <SmallBtn to="/compliance" primary>Open in compliance<ArrowRight className="w-3.5 h-3.5" /></SmallBtn>
              : <SmallBtn primary onClick={() => onSave(plan?.keys || [])}>{state === 'over' || state === 'cliff' ? 'Save with this plan' : state === 'safe' ? 'Track this building' : 'Save to compliance'}</SmallBtn>)}
            {(state === 'over' || state === 'cliff') && <SmallBtn to="/contractors">Get quotes</SmallBtn>}
            {state === 'none' && <SmallBtn to="/check?city=nyc">Try New York rules</SmallBtn>}
            <SmallBtn to={`/cities/${c.id}`}>{c.short} rules</SmallBtn>
          </div>
          {onSave && !saved && <p className="text-[11px] text-primary/45 mt-2">Saving adds a deadline reminder and puts it in the board report.</p>}
        </div>
      </div>
    </section>
  );
}

export function CheckPage() {
  const [q] = useSearchParams();
  const city = (cityById(q.get('city') || '')?.id || 'nyc') as CityId;
  return (
    <AppPage>
      <AppHeader eyebrow="Free fine checker · 7 cities" title="What will this building owe?" lead="Pick the city, enter last year's energy use, and see this period's and the next period's fine under that city's law." right={<SmallBtn to="/compliance">Compliance dashboard</SmallBtn>} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-8"><FineChecker initialCity={city} key={city} /></div>
    </AppPage>
  );
}

/* ================= /compliance: the manager's portfolio across cities ================= */
function useCompliance(session: any) {
  const [rows, setRows] = useState<CBuilding[] | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (session === undefined) return;
    if (!session) { setRows(SAMPLE); return; }
    listRecords('compliance').then((r) => setRows(r as any)).catch(() => setRows([]));
  }, [session?.id, session === null, tick]);
  return { rows, reload: () => setTick((t) => t + 1), setRows };
}

export function CompliancePage() {
  const session = useSession();
  const demo = !session;
  const { rows, reload, setRows } = useCompliance(session);
  const [cityF, setCityF] = useState<'all' | CityId>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<CBuilding>(blank('nyc'));
  const [toast, setToast] = useState<string | null>(null);
  const list = (rows || []).filter((b) => cityF === 'all' || b.city === cityF);
  const scored = list.map((b) => ({ b, a: assess(withMeasures(b, [])) }));
  const now = scored.reduce((s, x) => s + x.a.periods[0].fine, 0);
  const next = scored.reduce((s, x) => s + x.a.periods[1].fine, 0);
  const atRisk = scored.filter((x) => !x.a.periods[1].ok).length;
  const citiesIn = [...new Set((rows || []).map((b) => b.city))];
  const deadlines = citiesIn.flatMap((id) => cityById(id)!.deadlines.map((d) => ({ ...d, city: cityById(id)! }))).filter((d) => d.date >= new Date().toISOString().slice(0, 10)).sort((x, y) => x.date.localeCompare(y.date)).slice(0, 6);
  const sel = (rows || []).find((b) => (b.id || b.name) === open) || null;

  const persist = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); setToast(ok); reload(); } catch (e) { setToast(isPermissionError(e) ? 'Saving is blocked by the database rules. Deploy the latest firestore.rules.' : 'Could not save. Try again.'); }
  };
  const add = async (b: CBuilding) => {
    if (demo) { setRows([...(rows || []), { ...b, id: 'd' + Date.now() }]); setToast('Added to this sample view. Sign in to keep it.'); return; }
    await persist(() => addRecord('compliance', { ...b, status: 'active' } as any), 'Building added.');
  };
  const importCsv = (file: File) => file.text().then(async (t) => {
    const bs = parseCsv(t);
    if (!bs.length) { setToast('No rows found. Use the template columns.'); return; }
    if (demo) { setRows([...(rows || []), ...bs.map((b, i) => ({ ...b, id: 'c' + i + Date.now() }))]); setToast(`${bs.length} buildings added to the sample view.`); return; }
    await persist(() => Promise.all(bs.map((b) => addRecord('compliance', { ...b, status: 'active' } as any))), `${bs.length} buildings imported.`);
  });
  const exportCsv = () => {
    const head = 'name,city,law,type,sqft,eui,tco2e,fine_now,fine_next,next_deadline\n';
    const body = scored.map(({ b, a }) => [b.name, a.city.name, a.city.short, b.type, b.sqft, a.eui.toFixed(1), a.tons.toFixed(1), Math.round(a.periods[0].fine), Math.round(a.periods[1].fine), nextDeadline(a.city).date].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([head + body], { type: 'text/csv' }));
    const el = document.createElement('a'); el.href = url; el.download = 'civic-compliance.csv'; el.click(); URL.revokeObjectURL(url);
  };
  const tpl = () => { const url = URL.createObjectURL(new Blob([CSV_TEMPLATE], { type: 'text/csv' })); const el = document.createElement('a'); el.href = url; el.download = 'civic-buildings-template.csv'; el.click(); URL.revokeObjectURL(url); };

  return (
    <AppPage>
      <AppHeader eyebrow={`Compliance · ${citiesIn.length || 0} ${citiesIn.length === 1 ? 'city' : 'cities'}`} title="Every building, every limit."
        lead="Each building's limit, gap, fine and deadline under its own city's law, with the upgrades that close the gap."
        right={<>
          <SmallBtn onClick={() => { setAdding(true); setDraft(blank(cityF === 'all' ? 'nyc' : cityF)); }} primary><Plus className="w-3.5 h-3.5" />Add building</SmallBtn>
          <label className="inline-flex items-center gap-2 h-9 px-4 rounded-full text-[13px] font-medium border border-primary/20 bg-white hover:bg-primary/5 cursor-pointer"><UploadCloud className="w-3.5 h-3.5" />Import CSV<input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => e.target.files?.[0] && importCsv(e.target.files[0])} /></label>
          <SmallBtn onClick={exportCsv}><Download className="w-3.5 h-3.5" />Export</SmallBtn>
          <SmallBtn to="/compliance/report"><FileText className="w-3.5 h-3.5" />Board report</SmallBtn>
        </>} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-8 space-y-5">
        {demo && session !== undefined && (
          <div className="rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3" style={{ background: INK, color: '#fff' }}>
            <p className="text-sm">You're viewing a <b>sample portfolio</b> of fictional buildings across six cities. Sign in to add your own and keep them.</p>
            <Link to="/login" className="inline-flex items-center gap-2 h-9 px-4 rounded-full text-[13px] font-medium" style={{ background: SAGE, color: INK }}>Sign in<ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
        )}

        <Panel><div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <Stat label="Buildings" value={list.length} sub={`${citiesIn.length} cities`} />
          <Stat label="Fines this period" value={money(now)} sub="Yearly; DC is per cycle" tone={now ? 'orange' : undefined} />
          <Stat label="Fines next period" value={money(next)} sub="Per year, at stricter limits" tone={next ? 'orange' : undefined} />
          <Stat label="Over next limit" value={`${atRisk} of ${list.length}`} sub="Need a plan" tone={atRisk ? 'orange' : 'green'} />
        </div></Panel>

        {adding && (
          <Panel title="Add a building" right={<button type="button" aria-label="Close" onClick={() => setAdding(false)}><X className="w-4 h-4" /></button>}>
            <div className="grid lg:grid-cols-2 gap-6">
              <BuildingForm b={draft} set={setDraft} />
              <div><Result a={assess(draft)} b={draft} />
                <div className="mt-5 flex gap-2"><SmallBtn primary onClick={async () => { await add({ ...draft, name: draft.name || 'Untitled building' }); setAdding(false); }} disabled={!draft.sqft}>Save building</SmallBtn><SmallBtn onClick={tpl}>CSV template</SmallBtn></div></div>
            </div>
          </Panel>
        )}

        <div className="grid xl:grid-cols-[1fr_340px] gap-5">
          <Panel title="Buildings" note="Sorted by next period's fine" right={
            <BrandSelect aria-label="Filter by city" value={cityF} onChange={(e) => setCityF(e.target.value as any)} className="h-8 rounded-full border border-primary/15 bg-white px-3 text-xs"><option value="all">All cities</option>{sorted.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</BrandSelect>}>
            {rows === null ? <p className="text-sm text-primary/50">Loading…</p> : list.length === 0 ? (
              <div className="text-sm text-primary/60 space-y-3"><p>No buildings yet. Add one, or import a CSV with the template columns.</p><SmallBtn onClick={tpl}><Download className="w-3.5 h-3.5" />Download CSV template</SmallBtn></div>
            ) : (
              <div className="overflow-x-auto -mx-2"><table className="w-full min-w-[720px] text-sm">
                <thead><tr className="text-left font-geist-mono text-[10px] uppercase tracking-[0.14em] text-primary/50 border-b border-primary/15">
                  <th className="py-2.5 px-2">Building</th><th className="py-2.5 px-2">City</th><th className="py-2.5 px-2 text-right">Now</th><th className="py-2.5 px-2 text-right">Next period</th><th className="py-2.5 px-2">Status</th><th className="py-2.5 px-2"></th></tr></thead>
                <tbody>{[...scored].sort((x, y) => y.a.periods[1].fine - x.a.periods[1].fine).map(({ b, a }) => {
                  const k = b.id || b.name; const over = !a.periods[1].ok;
                  return (
                    <tr key={k} className={`border-b border-primary/10 cursor-pointer hover:bg-primary/[0.03] ${open === k ? 'bg-primary/[0.04]' : ''}`} onClick={() => setOpen(open === k ? null : k)}>
                      <td className="py-3 px-2"><p className="font-medium">{b.name}</p><p className="text-xs text-primary/45">{num(b.sqft)} sq ft · {a.city.types.find((t) => t.key === b.type)?.label || b.type}</p></td>
                      <td className="py-3 px-2"><p>{a.city.name}</p><p className="text-xs text-primary/45">{a.city.short}</p></td>
                      <td className="py-3 px-2 text-right tabular-nums" style={{ color: a.periods[0].fine ? ACCENT : undefined }}>{money(a.periods[0].fine)}</td>
                      <td className="py-3 px-2 text-right tabular-nums font-medium" style={{ color: a.periods[1].fine ? ACCENT : undefined }}>{money(a.periods[1].fine)}</td>
                      <td className="py-3 px-2">{a.city.metric === 'none' ? <Tag>Reporting only</Tag> : over ? <Tag tone="modeled">Needs plan</Tag> : <Tag tone="public">On track</Tag>}</td>
                      <td className="py-3 px-2 text-right"><ArrowRight className={`w-3.5 h-3.5 inline transition-transform ${open === k ? 'rotate-90' : ''}`} /></td>
                    </tr>);
                })}</tbody></table></div>
            )}
          </Panel>
          <Panel title="Upcoming deadlines" note="For the cities in this portfolio">
            {deadlines.length === 0 ? <p className="text-sm text-primary/50">Add a building to see its deadlines.</p> : (
              <ol className="border-l border-dashed border-primary/25 ml-1">{deadlines.map((d) => (
                <li key={d.city.id + d.date + d.label} className="pl-4 pb-4 relative"><span className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full" style={{ background: ACCENT }} />
                  <p className="text-sm font-medium">{fmtDate(d.date)} · {d.city.name}</p><p className="text-xs text-primary/55">{d.label}</p></li>))}</ol>
            )}
            <Link to="/cities" className="inline-flex items-center gap-1 text-xs mt-1 hover:underline">Rules for every city <ArrowRight className="w-3 h-3" /></Link>
          </Panel>
        </div>

        {sel && <PlanPanel key={sel.id || sel.name} b={sel} demo={demo} onSave={(measures) => demo ? (setRows((rows || []).map((x) => x === sel ? { ...x, measures } : x)), setToast('Plan updated in the sample view.')) : persist(() => updateRecord('compliance', sel.id!, { measures }), 'Plan saved.')}
          onDelete={() => demo ? (setRows((rows || []).filter((x) => x !== sel)), setOpen(null)) : persist(() => deleteRecord('compliance', sel.id!), 'Building removed.').then(() => setOpen(null))} />}
      </div>
      <Toast msg={toast} onClose={() => setToast(null)} />
    </AppPage>
  );
}

/* Upgrade planner for one building: pick measures, see the fine and payback move. */
function PlanPanel({ b, demo, onSave, onDelete }: { b: CBuilding; demo: boolean; onSave: (m: string[]) => void; onDelete: () => void }) {
  const [m, setM] = useState<string[]>(b.measures || []);
  const before = assess(b);
  const after = assess(withMeasures(b, m));
  const cost = planCost(b, m);
  const avoided = before.periods[1].fine - after.periods[1].fine;
  const saved = before.energyCost - after.energyCost;
  const yearly = avoided + saved;
  const payback = yearly > 0 ? cost / yearly : 0;
  return (
    <Panel title={`Plan · ${b.name}`} note={`${before.city.law} · ${num(b.sqft)} sq ft`} right={<div className="flex gap-2"><SmallBtn primary onClick={() => onSave(m)}>Save plan</SmallBtn><SmallBtn onClick={onDelete}><Trash2 className="w-3.5 h-3.5" />Remove</SmallBtn></div>}>
      <div className="grid lg:grid-cols-[1fr_1fr] gap-6">
        <div>
          <div className="flex items-center justify-between gap-2 mb-3"><p className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">Upgrades</p>
            {!before.periods[1].ok && <button type="button" onClick={() => setM(smallestPlan(b).keys)} className="text-xs underline underline-offset-4">Suggest the smallest plan</button>}</div>
          <div className="space-y-2">{MEASURES.map((x) => {
            const on = m.includes(x.key);
            return (
              <label key={x.key} className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${on ? 'border-primary/40 bg-white' : 'border-primary/10 bg-white/60 hover:border-primary/25'}`}>
                <input type="checkbox" checked={on} onChange={() => setM(on ? m.filter((k) => k !== x.key) : [...m, x.key])} className="mt-0.5 w-4 h-4 accent-[#082E29]" />
                <span className="flex-1"><span className="text-sm font-medium block">{x.label}</span><span className="text-xs text-primary/55">{x.note}</span></span>
                <span className="text-xs tabular-nums text-primary/60 whitespace-nowrap">{money(x.costSf * b.sqft)}</span>
              </label>);
          })}</div>
          <p className="text-[11px] text-primary/45 mt-3">{MEASURE_NOTE}</p>
        </div>
        <div>
          <div className="grid grid-cols-2 gap-5">
            <Stat label="Next-period fine" value={money(after.periods[1].fine)} sub={`was ${money(before.periods[1].fine)}`} tone={after.periods[1].fine ? 'orange' : 'green'} />
            <Stat label="Plan cost" value={money(cost)} sub="Before rebates and incentives" />
            <Stat label="Saved each year" value={money(yearly)} sub={`${money(avoided)} fines + ${money(saved)} energy`} tone={yearly ? 'green' : undefined} />
            <Stat label="Simple payback" value={payback ? `${payback.toFixed(1)} yrs` : '·'} sub="Cost ÷ yearly savings" />
          </div>
          <div className="mt-6 rounded-2xl p-5" style={{ background: after.periods[1].ok ? '#E8EEDF' : '#FFF1E3' }}>
            <p className="text-sm font-medium" style={{ color: after.periods[1].ok ? '#355E3B' : '#A34B00' }}>{before.city.metric === 'none' ? 'No limit applies in this city. These upgrades are about the energy bill.' : after.periods[1].ok ? `This plan keeps the building under its ${before.periods[1].label} limit.` : m.length ? `Still over the ${before.periods[1].label} limit. Add upgrades or plan to pay the balance.` : 'Pick upgrades to see how far they close the gap.'}</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2"><SmallBtn to="/contractors">Get contractor quotes</SmallBtn><SmallBtn to={`/cities/${b.city}`}>{before.city.name} rules</SmallBtn></div>
          {demo && <p className="text-[11px] text-primary/45 mt-3">Sample building. Sign in to save plans.</p>}
        </div>
      </div>
    </Panel>
  );
}

/* Printable board report for the whole portfolio. */
export function ComplianceReport() {
  const session = useSession();
  const { rows } = useCompliance(session);
  const scored = (rows || []).map((b) => ({ b, a: assess(withMeasures(b, [])), p: assess(withMeasures(b, b.measures || [])), cost: planCost(b, b.measures || []) }));
  const tot = (f: (x: typeof scored[0]) => number) => scored.reduce((s, x) => s + f(x), 0);
  return (
    <div className="min-h-screen pt-24 pb-16 print:pt-0" style={{ background: PAPER }}>
      <div className="max-w-4xl mx-auto px-6 bg-white rounded-2xl border border-primary/10 p-8 md:p-12 print:border-0 print:rounded-none">
        <div className="flex items-start justify-between gap-4">
          <div><p className="font-geist-mono text-[10.5px] uppercase tracking-[0.18em] text-primary/50">Board report · Building performance laws</p>
            <h1 className="font-geist text-[32px] tracking-[-0.03em] mt-2">Fines and plans, by building</h1>
            <p className="text-sm text-primary/55 mt-1">Prepared {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}{!session ? ' · Sample portfolio' : ''}</p></div>
          <button type="button" onClick={() => window.print()} className="print:hidden inline-flex items-center gap-2 h-9 px-4 rounded-full text-[13px] font-medium text-white" style={{ background: INK }}><FileText className="w-3.5 h-3.5" />Print or save PDF</button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mt-8 py-6 border-y border-primary/10">
          <Stat label="Buildings" value={scored.length} />
          <Stat label="Fines next period" value={money(tot((x) => x.a.periods[1].fine))} sub="Per year, no action" tone="orange" />
          <Stat label="With saved plans" value={money(tot((x) => x.p.periods[1].fine))} sub="Per year" tone="green" />
          <Stat label="Plan cost" value={money(tot((x) => x.cost))} sub="Planning level" />
        </div>
        <table className="w-full text-sm mt-6"><thead><tr className="text-left font-geist-mono text-[10px] uppercase tracking-[0.14em] text-primary/50 border-b border-primary/15">
          <th className="py-2">Building</th><th className="py-2">Law</th><th className="py-2 text-right">Fine, no action</th><th className="py-2 text-right">Fine with plan</th><th className="py-2 text-right">Plan cost</th></tr></thead>
          <tbody>{scored.map(({ b, a, p, cost }) => <tr key={b.id || b.name} className="border-b border-primary/10"><td className="py-2.5">{b.name}<span className="block text-xs text-primary/45">{a.city.name}</span></td><td className="py-2.5">{a.city.short}</td><td className="py-2.5 text-right tabular-nums">{money(a.periods[1].fine)}</td><td className="py-2.5 text-right tabular-nums">{money(p.periods[1].fine)}</td><td className="py-2.5 text-right tabular-nums">{money(cost)}</td></tr>)}</tbody></table>
        <p className="text-[11px] text-primary/45 mt-6 leading-relaxed">Estimates from each city's published rules and the energy data entered. Not a filing; a licensed professional certifies filings where the city requires it. {MEASURE_NOTE}</p>
        <Link to="/compliance" className="print:hidden inline-flex items-center gap-1 text-xs mt-4 hover:underline">Back to compliance <ArrowRight className="w-3 h-3" /></Link>
      </div>
    </div>
  );
}
