import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { loadBuildings, Building, matches, toCsv, download, fmt, datasetFor, LENSES, Lens, lensScore, SYSTEMS } from '../../lib/intel';
import { addRecord, deleteRecord } from '../../lib/backend';
import { AppPage, AppHeader, ScorePill, ConfDot, SmallBtn, inputCls, AddToPortfolio, Toast, useSession, useRecords, Tag } from './ui';
import { Download, Search, Layers, Star, X, ChevronRight, Filter } from '../../icons';
import { INK, ACCENT } from '../brand';
import { BrandSelect } from '../Select';

const SIZES: [string, number, number][] = [['Any size', 0, Infinity], ['Under 100k sq ft', 0, 100000], ['100k to 250k', 100000, 250000], ['250k to 500k', 250000, 500000], ['500k to 1M', 500000, 1000000], ['Over 1M sq ft', 1000000, Infinity]];
const ERAS: [string, number, number][] = [['Any year', 0, 9999], ['Before 1950', 0, 1949], ['1950 to 1979', 1950, 1979], ['1980 to 1999', 1980, 1999], ['2000 and later', 2000, 9999]];
const SORTS: [string, string][] = [['score', 'Opportunity score'], ['cost', 'Modeled energy spend'], ['eui', 'Energy use per sq ft'], ['trend', 'Worsening trend'], ['sqft', 'Floor area'], ['name', 'Name']];
const PAGE = 40;

// Map bounds fitted to the buildings shown (one city at a time).
function boundsOf(rows: Building[]) {
  const la = rows.map((b) => b.lat).filter((x): x is number => x != null).sort((a, b) => a - b);
  const lo = rows.map((b) => b.lon).filter((x): x is number => x != null).sort((a, b) => a - b);
  if (la.length < 2) return null;
  const q = (a: number[], p: number) => a[Math.min(a.length - 1, Math.max(0, Math.round((a.length - 1) * p)))];
  const n = q(la, 0.995), s = q(la, 0.005), w = q(lo, 0.005), e = q(lo, 0.995);
  const pad = 0.04;
  return { n: n + (n - s) * pad, s: s - (n - s) * pad, w: w - (e - w) * pad, e: e + (e - w) * pad };
}
const CITY_OPTS: [string, string][] = [['', 'All cities'], ['chicago', 'Chicago'], ['nyc', 'New York'], ['boston', 'Boston'], ['wa', 'Seattle'], ['denver', 'Denver'], ['dc', 'Washington, DC']];

function DotMap({ rows, selected, hover, onPick }: { rows: Building[]; selected: Set<string>; hover: string | null; onPick: (b: Building) => void }) {
  const B = useMemo(() => boundsOf(rows) || { n: 42.03, s: 41.64, w: -87.94, e: -87.52 }, [rows]);
  const ref = useRef<HTMLCanvasElement>(null);
  const pts = useRef<{ x: number; y: number; b: Building }[]>([]);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const draw = () => {
      const r = c.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = r.width * dpr; c.height = r.height * dpr;
      const g = c.getContext('2d')!; g.scale(dpr, dpr); g.clearRect(0, 0, r.width, r.height);
      // faint grid like the landing art
      g.strokeStyle = 'rgba(8,46,41,0.06)'; g.lineWidth = 1;
      for (let x = 0; x < r.width; x += 32) { g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, r.height); g.stroke(); }
      for (let y = 0; y < r.height; y += 32) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(r.width, y + .5); g.stroke(); }
      const sx = (lon: number) => ((lon - B.w) / (B.e - B.w)) * (r.width - 24) + 12;
      const sy = (lat: number) => ((B.n - lat) / (B.n - B.s)) * (r.height - 24) + 12;
      pts.current = [];
      const sorted = [...rows].sort((a, b) => a.score - b.score);
      for (const b of sorted) {
        if (b.lat == null || b.lon == null) continue;
        const x = sx(b.lon), y = sy(b.lat);
        pts.current.push({ x, y, b });
        const hi = b.score >= 60, mid = b.score >= 40;
        g.fillStyle = hi ? 'rgba(255,117,0,0.85)' : mid ? 'rgba(8,46,41,0.55)' : 'rgba(8,46,41,0.22)';
        g.beginPath(); g.arc(x, y, hi ? 2.6 : 2, 0, Math.PI * 2); g.fill();
      }
      for (const p of pts.current) if (selected.has(p.b.id) || hover === p.b.id) {
        g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 7, 0, Math.PI * 2); g.stroke();
      }
    };
    draw();
    const ro = new ResizeObserver(draw); ro.observe(c);
    return () => ro.disconnect();
  }, [rows, selected, hover, B]);
  const click = (e: React.MouseEvent) => {
    const r = ref.current!.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
    let best: any = null, d = 100;
    for (const p of pts.current) { const q = (p.x - x) ** 2 + (p.y - y) ** 2; if (q < d) { d = q; best = p; } }
    if (best) onPick(best.b);
  };
  return <canvas ref={ref} onClick={click} className="w-full h-full cursor-crosshair" aria-label="Map of matching buildings. Orange dots score 60 or more." />;
}

export function ExplorerPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const session = useSession();
  const saved = useRecords('searches', session);
  const [all, setAll] = useState<Building[] | null>(null);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [hover, setHover] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);

  useEffect(() => { loadBuildings().then(setAll).catch(() => setErr('The building data did not load. Refresh to try again.')); }, []);

  const f = {
    q: params.get('q') || '', city: params.get('city') || '', type: params.get('type') || '', area: params.get('area') || '', zip: params.get('zip') || '',
    size: +(params.get('size') || 0), era: +(params.get('era') || 0), min: +(params.get('min') || 0),
    energy: params.get('energy') !== '0', sort: params.get('sort') || 'score', fix: params.get('fix') || '', lens: ((params.get('lens') || 'balanced') in LENSES ? params.get('lens') || 'balanced' : 'balanced') as Lens,
  };
  const set = (k: string, v: string | number | boolean) => {
    setParams(() => {
      const p = new URLSearchParams(window.location.hash.split('?')[1] || '');
      if (k === 'energy') { v ? p.delete('energy') : p.set('energy', '0'); }
      else { const val = String(v); if (!val || val === '0' || (k === 'sort' && val === 'score') || (k === 'lens' && val === 'balanced')) p.delete(k); else p.set(k, val); }
      return p;
    }, { replace: true }); setPage(0);
  };

  const inCity = useMemo(() => (all || []).filter((b) => !f.city || b.city === f.city), [all, f.city]);
  const types = useMemo(() => {
    const m = new Map<string, number>(); inCity.forEach((b) => m.set(b.type, (m.get(b.type) || 0) + 1));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [inCity]);
  const areas = useMemo(() => Array.from(new Set(inCity.map((b) => b.area).filter(Boolean))).sort(), [inCity]);
  const cityCounts = useMemo(() => { const m = new Map<string, number>(); all?.forEach((b) => m.set(b.city, (m.get(b.city) || 0) + 1)); return m; }, [all]);

  const rows = useMemo(() => {
    if (!all) return [];
    const [, smin, smax] = SIZES[f.size] || SIZES[0];
    const [, emin, emax] = ERAS[f.era] || ERAS[0];
    const out = inCity.filter((b) => matches(b, f.q) && (!f.type || b.type === f.type) && (!f.area || b.area === f.area) && (!f.zip || b.zip.startsWith(f.zip))
      && b.sqft >= smin && b.sqft < smax && (f.era === 0 || (b.yearBuilt != null && b.yearBuilt >= emin && b.yearBuilt <= emax)) && (!f.fix || !!SYSTEMS.find((x) => x.key === f.fix)?.test(b)) && lensScore(b, f.lens) >= f.min && (!f.energy || b.eui != null));
    const key: Record<string, (b: Building) => number | string> = { score: (b) => -lensScore(b, f.lens), cost: (b) => -(b.annualCost || 0), eui: (b) => -(b.eui || 0), trend: (b) => -(b.trendPct ?? -99), sqft: (b) => -b.sqft, name: (b) => b.name };
    const k = key[f.sort] || key.score;
    return out.sort((a, b) => { const x = k(a), y = k(b); return x < y ? -1 : x > y ? 1 : 0; });
  }, [all, params]);

  const pageRows = rows.slice(page * PAGE, page * PAGE + PAGE);
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allOnPage = pageRows.length > 0 && pageRows.every((b) => sel.has(b.id));
  const selRows = all?.filter((b) => sel.has(b.id)) || [];
  const totalCost = rows.reduce((s, b) => s + (b.annualCost || 0), 0);
  const high = rows.filter((b) => lensScore(b, f.lens) >= 60).length;

  const [naming, setNaming] = useState<string | null>(null);
  const saveSearch = async () => {
    const name = (naming || '').trim() || [f.city && CITY_OPTS.find((c) => c[0] === f.city)?.[1], f.type, f.area, f.zip].filter(Boolean).join(', ') || 'My search';
    await addRecord('searches', { name, query: params.toString(), status: 'saved' });
    saved.reload(); setNaming(null); setToast('Search saved');
  };

  return (
    <AppPage>
      <AppHeader eyebrow="Building explorer · Free"
        title={<>Every benchmarked building in six cities, scored and sourced.</>}
        lead={<>{all ? all.length.toLocaleString() : 'About 54,000'} buildings from the public energy data of Chicago, New York, Boston, Seattle, Denver and Washington DC. Each one has a canonical ID, a transparent opportunity score against peers in its own city, and the evidence behind it. <Link to="/methodology" className="underline decoration-primary/30">How scoring works</Link></>}
        right={<>
          <SmallBtn onClick={() => download(`civic-buildings-${rows.length}.csv`, toCsv(rows))} disabled={!rows.length}><Download className="w-4 h-4" />Export CSV</SmallBtn>
          {!session ? <SmallBtn to="/signup"><Star className="w-4 h-4" />Save search</SmallBtn> : naming === null ? <SmallBtn onClick={() => setNaming([f.type, f.area, f.zip].filter(Boolean).join(', '))}><Star className="w-4 h-4" />Save search</SmallBtn> : (
            <form onSubmit={(e) => { e.preventDefault(); saveSearch(); }} className="flex gap-2"><input autoFocus aria-label="Search name" value={naming} onChange={(e) => setNaming(e.target.value)} placeholder="Name this search" className={`${inputCls} h-9 w-48`} /><SmallBtn primary onClick={saveSearch}>Save</SmallBtn></form>)}
        </>} />

      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-6">
        {/* Filters */}
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-3 text-primary/40" />
            <input aria-label="Search by name, address, ZIP or ID" value={f.q} onChange={(e) => set('q', e.target.value)} placeholder="Name, address, ZIP or city ID" className={`${inputCls} w-full pl-9`} />
          </div>
          <BrandSelect aria-label="City" value={f.city} onChange={(e) => { set('city', e.target.value); }} className={`${inputCls} max-w-[200px]`}>
            {CITY_OPTS.map(([v, l]) => <option key={v} value={v}>{l}{v && cityCounts.get(v) ? ` (${cityCounts.get(v)!.toLocaleString()})` : ''}</option>)}
          </BrandSelect>
          <BrandSelect aria-label="Building type" value={f.type} onChange={(e) => set('type', e.target.value)} className={`${inputCls} max-w-[220px]`}>
            <option value="">All types</option>{types.map(([t, n]) => <option key={t} value={t}>{t} ({n})</option>)}
          </BrandSelect>
          <BrandSelect aria-label="Community area" value={f.area} onChange={(e) => set('area', e.target.value)} className={`${inputCls} max-w-[200px]`}>
            <option value="">All areas</option>{areas.map((a) => <option key={a} value={a}>{a}</option>)}
          </BrandSelect>
          <input aria-label="ZIP" value={f.zip} onChange={(e) => set('zip', e.target.value.replace(/\D/g, '').slice(0, 5))} placeholder="ZIP" className={`${inputCls} w-24`} />
          <BrandSelect aria-label="Floor area" value={f.size} onChange={(e) => set('size', e.target.value)} className={inputCls}>{SIZES.map(([l], i) => <option key={l} value={i}>{l}</option>)}</BrandSelect>
          <BrandSelect aria-label="Year built" value={f.era} onChange={(e) => set('era', e.target.value)} className={inputCls}>{ERAS.map(([l], i) => <option key={l} value={i}>{l}</option>)}</BrandSelect>
          <label className="flex items-center gap-2 text-sm text-primary/70 px-2"><span className="font-geist-mono text-[11px] uppercase tracking-wider">Score ≥</span>
            <input aria-label="Minimum score" type="range" min={0} max={90} step={5} value={f.min} onChange={(e) => set('min', e.target.value)} className="accent-[#FF7500] w-24" /><span className="tabular-nums w-6">{f.min}</span></label>
          <BrandSelect aria-label="Upgrade system" value={f.fix} onChange={(e) => set('fix', e.target.value)} className={inputCls}><option value="">Any system</option>{SYSTEMS.map((x) => <option key={x.key} value={x.key}>Signs of: {x.name}</option>)}</BrandSelect>
          <BrandSelect aria-label="Scoring lens" value={f.lens} onChange={(e) => set('lens', e.target.value)} className={inputCls} title={LENSES[f.lens].note}>{(Object.keys(LENSES) as Lens[]).map((k) => <option key={k} value={k}>Lens: {LENSES[k].label}</option>)}</BrandSelect>
          <label className="flex items-center gap-2 text-sm text-primary/70 px-2"><input type="checkbox" checked={f.energy} onChange={(e) => set('energy', e.target.checked)} className="accent-[#082E29]" />Has energy data</label>
        </div>

        {session && saved.rows.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="font-geist-mono text-[10px] uppercase tracking-[0.18em] text-primary/45">Saved</span>
            {saved.rows.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1 rounded-full border border-primary/15 bg-white pl-3 pr-1 h-7 text-xs">
                <button onClick={() => { setParams(new URLSearchParams(s.query)); setPage(0); }}>{s.name}</button>
                <button aria-label={`Delete ${s.name}`} onClick={async () => { await deleteRecord('searches', s.id!); saved.reload(); }} className="w-5 h-5 grid place-items-center rounded-full hover:bg-primary/5"><X className="w-3 h-3" /></button>
              </span>
            ))}
          </div>
        )}

        {/* Summary strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-5 py-3 border-y border-dashed border-primary/15">
          <p className="text-sm text-primary/70"><span className="font-geist text-primary text-lg tabular-nums">{all ? rows.length.toLocaleString() : '…'}</span> buildings · <span className="tabular-nums">{high.toLocaleString()}</span> score 60+ · about <span className="tabular-nums">{fmt.money(totalCost)}</span> a year in energy <Tag tone="modeled">modeled</Tag>{f.lens !== 'balanced' && <span className="ml-2 text-xs text-primary/50">Lens: {LENSES[f.lens].label}, {LENSES[f.lens].note.split(': ')[0].toLowerCase()}.</span>}</p>
          <div className="flex items-center gap-2">
            <BrandSelect aria-label="Sort" value={f.sort} onChange={(e) => set('sort', e.target.value)} className={`${inputCls} h-9`}>{SORTS.map(([k, l]) => <option key={k} value={k}>Sort: {l}</option>)}</BrandSelect>
            <SmallBtn onClick={() => setShowMap(!showMap)}><Layers className="w-4 h-4" />{showMap ? 'Hide map' : 'Show map'}</SmallBtn>
          </div>
        </div>

        {err && <p className="mt-6 text-sm" style={{ color: ACCENT }}>{err}</p>}

        <div className={`grid gap-6 mt-5 ${showMap ? 'lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]' : ''}`}>
          {showMap && (
            <div className="lg:sticky lg:top-20 self-start">
              <div className="h-[340px] lg:h-[calc(100vh-170px)] max-h-[720px] rounded-2xl border border-primary/10 bg-white/60 overflow-hidden relative">
                {all && (f.city && rows.some((b) => b.lat != null) ? <DotMap rows={rows} selected={sel} hover={hover} onPick={(b) => navigate(`/building/${b.id}`)} /> : (
                  <div className="h-full grid place-items-center p-8 text-center">
                    <div>
                      <p className="font-geist text-xl">{f.city ? 'This city does not publish building locations.' : 'Pick a city to see its map.'}</p>
                      <p className="text-sm text-primary/55 mt-2">{f.city ? 'Every building is still in the list.' : 'The list shows every city.'}</p>
                      {!f.city && <div className="mt-5 flex flex-wrap justify-center gap-2">{CITY_OPTS.filter(([v]) => v && v !== 'boston' && v !== 'denver').map(([v, l]) => <button key={v} type="button" onClick={() => set('city', v)} className="h-8 px-3 rounded-full border border-primary/15 bg-white text-xs hover:border-primary/40">{l}</button>)}</div>}
                    </div>
                  </div>))}
                <div className="absolute left-3 bottom-3 flex gap-3 text-[11px] text-primary/60 bg-[#F6F5EC]/90 rounded-full px-3 py-1.5">
                  <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full inline-block" style={{ background: ACCENT }} />60+</span>
                  <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full inline-block bg-primary/60" />40 to 59</span>
                  <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full inline-block bg-primary/20" />under 40</span>
                  <span>· click a dot</span>
                </div>
              </div>
            </div>
          )}

          <div>
            <div className="overflow-x-auto rounded-2xl border border-primary/10 bg-white/70">
              <table className="w-full text-sm min-w-[720px]">
                <thead className="text-left text-primary/50 font-geist-mono text-[10px] uppercase tracking-[0.14em]">
                  <tr className="border-b border-primary/10">
                    <th className="p-3 w-8"><input aria-label="Select page" type="checkbox" checked={allOnPage} onChange={() => setSel((s) => { const n = new Set(s); pageRows.forEach((b) => allOnPage ? n.delete(b.id) : n.add(b.id)); return n; })} className="accent-[#082E29]" /></th>
                    <th className="p-3 font-normal">Building</th><th className="p-3 font-normal">Type</th><th className="p-3 font-normal text-right">EUI vs peers</th><th className="p-3 font-normal text-right">Spend</th><th className="p-3 font-normal">Score</th><th className="p-3 font-normal">Confidence</th><th />
                  </tr>
                </thead>
                <tbody>
                  {!all && Array.from({ length: 8 }).map((_, i) => <tr key={i} className="border-b border-primary/5"><td colSpan={8} className="p-3"><div className="h-5 rounded bg-primary/5 animate-pulse" /></td></tr>)}
                  {all && pageRows.length === 0 && <tr><td colSpan={8} className="p-10 text-center text-primary/55">No buildings match. Loosen a filter, or <button className="underline" onClick={() => setParams(new URLSearchParams())}>clear them all</button>.</td></tr>}
                  {pageRows.map((b) => (
                    <tr key={b.id} onMouseEnter={() => setHover(b.id)} onMouseLeave={() => setHover(null)} className={`border-b border-primary/5 hover:bg-primary/[0.03] ${sel.has(b.id) ? 'bg-[#FFF6EE]' : ''}`}>
                      <td className="p-3"><input aria-label={`Select ${b.name}`} type="checkbox" checked={sel.has(b.id)} onChange={() => toggle(b.id)} className="accent-[#082E29]" /></td>
                      <td className="p-3"><Link to={`/building/${b.id}`} className="font-medium text-primary hover:underline">{b.name}</Link><p className="text-xs text-primary/50">{b.address} · {b.zip} · {b.area}</p></td>
                      <td className="p-3 text-primary/65 text-xs">{b.type}<br />{fmt.int(b.sqft)} sq ft</td>
                      <td className="p-3 text-right tabular-nums text-xs">{b.eui ? <><span className="text-primary">{fmt.one(b.eui)}</span><span className="text-primary/40"> / {fmt.one(b.peerMedian)}</span><br /><span className="text-primary/50">{b.percentile}th pct</span></> : <span className="text-primary/40">no data</span>}</td>
                      <td className="p-3 text-right tabular-nums text-xs">{fmt.money(b.annualCost)}</td>
                      <td className="p-3"><ScorePill score={lensScore(b, f.lens)} small /></td>
                      <td className="p-3"><ConfDot c={b.confidence} /></td>
                      <td className="p-3"><Link to={`/building/${b.id}`} aria-label={`Open ${b.name}`}><ChevronRight className="w-4 h-4" /></Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > PAGE && (
              <div className="flex items-center justify-between mt-4 text-sm text-primary/60">
                <span className="tabular-nums">{page * PAGE + 1} to {Math.min(rows.length, (page + 1) * PAGE)} of {rows.length.toLocaleString()}</span>
                <div className="flex gap-2"><SmallBtn onClick={() => setPage(page - 1)} disabled={page === 0}>Previous</SmallBtn><SmallBtn onClick={() => setPage(page + 1)} disabled={(page + 1) * PAGE >= rows.length}>Next</SmallBtn></div>
              </div>
            )}
            <p className="text-xs text-primary/45 mt-4">Sources: {(f.city ? [f.city] : ['chicago', 'nyc', 'boston', 'wa', 'denver', 'dc']).map((c, k) => <span key={c}>{k ? '; ' : ''}<a className="underline" href={datasetFor(c).url} target="_blank" rel="noopener noreferrer">{datasetFor(c).publisher}</a></span>)}. EUI is site energy in kBtu per sq ft (weather-normalized where the city publishes it), latest reported year. Spend is modeled at typical commercial rates for each city.</p>
          </div>
        </div>
      </div>

      {sel.size > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex flex-wrap items-center gap-2 rounded-full bg-[#F6F5EC] border border-primary/15 shadow-[0_20px_40px_rgba(8,46,41,0.18)] pl-5 pr-2 py-2">
          <span className="text-sm"><b className="tabular-nums">{sel.size}</b> selected</span>
          <SmallBtn primary onClick={() => navigate(`/compare?ids=${selRows.slice(0, 4).map((b) => b.id).join(',')}`)} disabled={sel.size < 2}><Filter className="w-4 h-4" />Compare{sel.size > 4 ? ' first 4' : ''}</SmallBtn>
          <AddToPortfolio up ids={Array.from(sel)} onDone={setToast} />
          <SmallBtn onClick={() => download(`civic-selected-${sel.size}.csv`, toCsv(selRows))}><Download className="w-4 h-4" />CSV</SmallBtn>
          <button onClick={() => setSel(new Set())} className="w-9 h-9 grid place-items-center rounded-full hover:bg-primary/5" aria-label="Clear selection"><X className="w-4 h-4" /></button>
        </div>
      )}
      <Toast msg={toast} onClose={() => setToast(null)} />
    </AppPage>
  );
}

export default ExplorerPage;
