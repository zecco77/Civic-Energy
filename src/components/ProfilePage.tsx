import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ProfileSettings, ProfileRecords } from './ProfileExtras';
import { getProfile, listPortfolio, addPortfolio, updatePortfolio, deletePortfolio, signOutUser, listRecords, PortfolioRecord } from '../lib/backend';
import { BenchmarkingData } from '../services/chicagoData';
import { AppPage, AppHeader, Panel, Stat, SmallBtn, inputCls, Toast, useSession, Tag } from './intel/ui';
import { loadBuildings, matches, Building } from '../lib/intel';
import { CBuilding, assess, cityById, money, num, CityId } from '../lib/cities';
import { ArrowRight, Plus, Trash2, Pencil, Search, LogOut, Calendar } from '../icons';

const ACCENT = '#FF7500', INK = '#082E29';
const TABS = [['overview', 'Overview'], ['buildings', 'Saved buildings'], ['records', 'Plans and records'], ['settings', 'Account']] as const;
type Tab = typeof TABS[number][0];
const fmtDate = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export function ProfilePage({ onSelect }: { onSelect?: (b: BenchmarkingData) => void }) {
  const session = useSession();
  const navigate = useNavigate();
  const [q, setQ] = useSearchParams();
  const tab = (TABS.find(([k]) => k === q.get('tab'))?.[0] || 'overview') as Tab;
  const setTab = (t: Tab) => setQ(t === 'overview' ? {} : { tab: t });

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [saved, setSaved] = useState<PortfolioRecord[] | null>(null);
  const [comp, setComp] = useState<CBuilding[] | null>(null);
  const [index, setIndex] = useState<Building[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const reload = () => {
    listPortfolio().then((r) => setSaved(r)).catch(() => setSaved([]));
    listRecords('compliance').then((r) => setComp(r as any)).catch(() => setComp([]));
  };
  useEffect(() => {
    if (session === null) { navigate('/login'); return; }
    if (!session) return;
    getProfile().then((p: any) => { setName(`${p?.firstName || ''}`.trim() || session.name?.split(' ')[0] || ''); setRole([p?.role, p?.company].filter(Boolean).join(' · ')); }).catch(() => setName(session.name?.split(' ')[0] || ''));
    reload();
    loadBuildings().then(setIndex).catch(() => setIndex([]));
  }, [session?.id, session === null]);

  const byId = useMemo(() => new Map((index || []).map((b) => [b.id, b])), [index]);
  const rows = (saved || []).map((r) => ({ r, b: byId.get(r.buildingId) || null }));
  const assessed = (comp || []).map((b) => ({ b, a: assess(b) }));
  const fineNext = assessed.reduce((s, x) => s + x.a.periods[1].fine, 0);
  const overNext = assessed.filter((x) => x.a.city.metric !== 'none' && !x.a.periods[1].ok);
  const spend = rows.reduce((s, x) => s + (x.b?.annualCost || 0), 0);
  const cities = [...new Set([...(comp || []).map((b) => b.city), ...rows.map((x) => x.b?.city).filter(Boolean)] as string[])];
  const deadlines = cities.map((c) => cityById(c)).filter(Boolean).flatMap((c) => c!.deadlines.map((d) => ({ ...d, city: c! })))
    .filter((d) => d.date >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);

  const steps: { t: string; d: string; to: string; hot?: boolean }[] = [];
  overNext.sort((x, y) => y.a.periods[1].fine - x.a.periods[1].fine).slice(0, 2).forEach(({ b, a }) => steps.push({ t: `Plan for ${b.name}`, d: `${money(a.periods[1].fine)} a year under ${a.city.short} from ${a.periods[1].label.match(/\d{4}/)?.[0] || 'the next cycle'}, if nothing changes.`, to: '/compliance', hot: true }));
  const untracked = rows.filter((x) => x.b && !(comp || []).some((c) => c.name === x.b!.name));
  if (untracked.length) steps.push({ t: `Check ${untracked[0].b!.name} against its city's law`, d: `${untracked.length} saved ${untracked.length === 1 ? 'building is' : 'buildings are'} not in compliance tracking yet.`, to: `/check?city=${untracked[0].b!.city}` });
  if (!(comp || []).length) steps.push({ t: 'Check your first building\'s fine', d: 'Search it by name or address in any of seven cities. Free, no card.', to: '/check' });
  if ((comp || []).length) steps.push({ t: 'Send the board report', d: 'Fines with and without each plan, ready to print or save as a PDF.', to: '/compliance/report' });
  if (!(saved || []).length) steps.push({ t: 'Save the buildings you manage', d: 'Search 54,000 buildings in six cities and keep them in one list.', to: '/profile?tab=buildings' });

  const loading = session === undefined || saved === null || comp === null;

  return (
    <AppPage>
      <AppHeader eyebrow={`My profile${role ? ' · ' + role : ''}`} title={name ? `Hello, ${name}.` : 'Your buildings and plans.'}
        lead="Your saved buildings, the fines they face under their city's law, and what to do next."
        right={<>
          <SmallBtn primary onClick={() => setTab('buildings')}><Plus className="w-3.5 h-3.5" />Add building</SmallBtn>
          <SmallBtn to="/compliance">Compliance</SmallBtn>
          <SmallBtn onClick={async () => { await signOutUser().catch(() => {}); navigate('/'); }}><LogOut className="w-3.5 h-3.5" />Sign out</SmallBtn>
        </>} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-8 space-y-5">
        <div className="flex flex-wrap gap-2" role="tablist">
          {TABS.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`h-9 px-4 rounded-full text-[13px] font-medium border transition-colors ${tab === k ? 'text-white border-transparent' : 'border-primary/15 bg-white hover:border-primary/35'}`} style={tab === k ? { background: INK } : {}}>{l}</button>
          ))}
        </div>

        {loading ? <Panel><p className="text-sm text-primary/50">Loading your workspace…</p></Panel> : tab === 'overview' ? (<>
          <Panel><div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <Stat label="Saved buildings" value={saved!.length} sub={`${cities.length} ${cities.length === 1 ? 'city' : 'cities'}`} />
            <Stat label="In compliance tracking" value={comp!.length} sub={overNext.length ? `${overNext.length} need a plan` : 'None over the next limit'} tone={overNext.length ? 'orange' : comp!.length ? 'green' : undefined} />
            <Stat label="Fines next period" value={money(fineNext)} sub="Per year, if nothing changes" tone={fineNext ? 'orange' : undefined} />
            <Stat label="Energy spend" value={spend ? money(spend) : '·'} sub="Saved buildings, modeled at local rates" />
          </div></Panel>
          <div className="grid lg:grid-cols-[1.3fr_1fr] gap-5">
            <Panel title="What to do next" note="Ordered by what costs the most to leave alone">
              <ol className="space-y-2">{steps.slice(0, 4).map((s, i) => (
                <li key={s.t}><Link to={s.to} className="group flex items-start gap-3 rounded-xl border border-primary/10 bg-white p-4 hover:border-primary/30 transition-colors">
                  <span className="w-6 h-6 rounded-full grid place-items-center text-[11px] font-medium shrink-0 text-white" style={{ background: s.hot ? ACCENT : INK }}>{i + 1}</span>
                  <span className="flex-1"><span className="text-sm font-medium block">{s.t}</span><span className="text-xs text-primary/55">{s.d}</span></span>
                  <ArrowRight className="w-4 h-4 mt-1 text-primary/40 group-hover:text-primary" />
                </Link></li>))}</ol>
            </Panel>
            <Panel title="Upcoming deadlines" note={cities.length ? 'For the cities your buildings are in' : 'Add a building to see its deadlines'}>
              {deadlines.length ? <ol className="border-l border-dashed border-primary/25 ml-1">{deadlines.map((d) => (
                <li key={d.city.id + d.date + d.label} className="pl-4 pb-4 relative"><span className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full" style={{ background: ACCENT }} />
                  <p className="text-sm font-medium">{fmtDate(d.date)} · {d.city.name}</p><p className="text-xs text-primary/55">{d.label}</p></li>))}</ol>
                : <p className="text-sm text-primary/55">No dates yet.</p>}
              <Link to="/cities" className="inline-flex items-center gap-1 text-xs hover:underline"><Calendar className="w-3 h-3" />Every city's rules</Link>
            </Panel>
          </div>
          <SavedTable rows={rows.slice(0, 5)} onSelect={onSelect} compact onMore={() => setTab('buildings')} total={rows.length} reload={reload} setToast={setToast} />
        </>) : tab === 'buildings' ? (<>
          <AddBuilding index={index} saved={saved!} onAdded={(n) => { setToast(`${n} saved.`); reload(); }} />
          <SavedTable rows={rows} onSelect={onSelect} reload={reload} setToast={setToast} total={rows.length} />
        </>) : tab === 'records' ? <ProfileRecords /> : <ProfileSettings email={session?.email || ''} />}
      </div>
      <Toast msg={toast} onClose={() => setToast(null)} />
    </AppPage>
  );
}

/* Search all six cities and save a building in one click. */
function AddBuilding({ index, saved, onAdded }: { index: Building[] | null; saved: PortfolioRecord[]; onAdded: (name: string) => void }) {
  const [term, setTerm] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const have = new Set(saved.map((s) => s.buildingId));
  const hits = useMemo(() => (index && term.trim().length >= 3 ? index.filter((b) => matches(b, term)).slice(0, 8) : []), [index, term]);
  const add = async (b: Building) => {
    setBusy(b.id);
    try {
      await addPortfolio({ buildingId: b.id, propertyName: b.name, address: b.address, propertyType: b.type, sqFt: b.sqft, yearBuilt: b.yearBuilt || undefined, energyStarScore: b.star || undefined, ghgEmissions: b.ghg || undefined, latitude: b.lat != null ? String(b.lat) : undefined, longitude: b.lon != null ? String(b.lon) : undefined } as PortfolioRecord);
      onAdded(b.name); setTerm('');
    } catch { /* the toast in the parent stays quiet; the row simply does not appear */ }
    setBusy(null);
  };
  return (
    <Panel title="Add a building" note="Search 54,000 buildings in Chicago, New York, Boston, Seattle, Denver and Washington DC">
      <div className="relative max-w-2xl">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-primary/35" />
        <input className={`${inputCls} w-full pl-9`} placeholder={index ? 'Building name, address or ZIP' : 'Loading six cities…'} value={term} onChange={(e) => setTerm(e.target.value)} disabled={!index} aria-label="Search buildings" />
      </div>
      {term.trim().length >= 3 && (
        <ul className="mt-3 max-w-2xl divide-y divide-primary/10 rounded-xl border border-primary/10 bg-white overflow-hidden">
          {hits.length === 0 ? <li className="px-4 py-3 text-sm text-primary/55">No match. Not every building is in a city's data; <Link to="/small-business" className="underline">use your bills instead</Link>.</li> : hits.map((b) => (
            <li key={b.id} className="flex items-center gap-3 px-4 py-3">
              <div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{b.name}</p><p className="text-xs text-primary/50 truncate">{b.address} · {b.cityName} · {num(b.sqft)} sq ft · {b.type}</p></div>
              {have.has(b.id) ? <Tag tone="public">Saved</Tag> : <SmallBtn onClick={() => add(b)} disabled={busy === b.id}><Plus className="w-3.5 h-3.5" />{busy === b.id ? 'Saving' : 'Save'}</SmallBtn>}
            </li>))}
        </ul>
      )}
    </Panel>
  );
}

function SavedTable({ rows, onSelect, compact, onMore, total, reload, setToast }: { rows: { r: PortfolioRecord; b: Building | null }[]; onSelect?: (b: BenchmarkingData) => void; compact?: boolean; onMore?: () => void; total: number; reload: () => void; setToast: (s: string) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [del, setDel] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const navigate = useNavigate();
  const open = (r: PortfolioRecord, b: Building | null) => {
    const rec: BenchmarkingData = b ? b.latest : { id: r.buildingId, row_id: r.buildingId, property_name: r.customName || r.propertyName, address: r.address, primary_property_type: r.propertyType || 'Unknown', year_built: '', gross_floor_area_buildings_sq_ft: String(r.sqFt || 0), energy_star_score: r.energyStarScore ? String(r.energyStarScore) : '', site_eui_kbtu_sq_ft: '', source_eui_kbtu_sq_ft: '', total_ghg_emissions_metric_tons_co2e: '' } as BenchmarkingData;
    onSelect ? onSelect(rec) : navigate(`/building/${r.buildingId}`);
  };
  return (
    <Panel title={compact ? 'Saved buildings' : `Saved buildings (${total})`} note={compact ? undefined : 'Open the dashboard, check the fine under its city\'s law, rename or remove'} right={compact && total > rows.length ? <SmallBtn onClick={onMore}>All {total}</SmallBtn> : undefined}>
      {rows.length === 0 ? <p className="text-sm text-primary/60">No saved buildings yet. {compact ? <button type="button" className="underline" onClick={onMore}>Add one</button> : 'Search above to add one.'}</p> : (
        <div className="overflow-x-auto -mx-2"><table className="w-full min-w-[820px] text-sm">
          <thead><tr className="text-left font-geist-mono text-[10px] uppercase tracking-[0.14em] text-primary/50 border-b border-primary/15">
            <th className="py-2.5 px-2">Building</th><th className="py-2.5 px-2">City</th><th className="py-2.5 px-2 text-right">ENERGY STAR</th><th className="py-2.5 px-2 text-right">vs peers</th><th className="py-2.5 px-2 text-right">Energy spend</th><th className="py-2.5 px-2"></th></tr></thead>
          <tbody>{rows.map(({ r, b }) => {
            const star = b?.star ?? r.energyStarScore ?? null;
            const nm = r.customName || r.propertyName;
            return (
              <tr key={r.id} className="border-b border-primary/10 align-middle">
                <td className="py-3 px-2">
                  {editing === r.id ? (
                    <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); await updatePortfolio(r.id!, { customName: draft.trim() || r.propertyName }).catch(() => setToast('Could not rename.')); setEditing(null); reload(); }}>
                      <input autoFocus className={`${inputCls} h-8`} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Building name" /><button type="submit" className="h-8 px-3 rounded-full text-[12px] font-medium text-white" style={{ background: INK }}>Save</button>
                    </form>
                  ) : <><p className="font-medium">{nm}</p><p className="text-xs text-primary/45">{r.address}{b ? ` · ${num(b.sqft)} sq ft · ${b.type}` : r.sqFt ? ` · ${num(r.sqFt)} sq ft` : ''}</p></>}
                </td>
                <td className="py-3 px-2">{b ? b.cityName : <span className="text-primary/45">Added by hand</span>}</td>
                <td className="py-3 px-2 text-right">{star ? <span className="inline-flex min-w-[36px] justify-center rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: star >= 75 ? '#E8EEDF' : star >= 50 ? 'rgba(8,46,41,.06)' : '#FFF1E3', color: star >= 75 ? '#355E3B' : star >= 50 ? INK : '#A34B00' }}>{star}</span> : <span className="text-primary/35">·</span>}</td>
                <td className="py-3 px-2 text-right tabular-nums">{b?.percentile != null ? <span style={{ color: b.percentile >= 60 ? ACCENT : undefined }}>{b.percentile >= 50 ? `Uses more than ${b.percentile}%` : `Better than ${100 - b.percentile}%`}</span> : <span className="text-primary/35">·</span>}</td>
                <td className="py-3 px-2 text-right tabular-nums">{b?.annualCost ? money(b.annualCost) : <span className="text-primary/35">·</span>}</td>
                <td className="py-3 px-2"><div className="flex items-center justify-end gap-1.5">
                  <SmallBtn onClick={() => open(r, b)}>Dashboard</SmallBtn>
                  {b && <SmallBtn to={`/check?city=${b.city}`}>Fine</SmallBtn>}
                  <button type="button" aria-label={`Rename ${nm}`} title="Rename" onClick={() => { setEditing(r.id!); setDraft(nm); }} className="w-9 h-9 grid place-items-center rounded-full border border-primary/15 bg-white hover:border-primary/35"><Pencil className="w-3.5 h-3.5" /></button>
                  {del === r.id ? <button type="button" onClick={async () => { await deletePortfolio(r.id!).catch(() => setToast('Could not remove.')); setDel(null); reload(); }} onBlur={() => setDel(null)} autoFocus className="h-9 px-3 rounded-full text-[12px] font-medium text-white" style={{ background: '#C9584A' }}>Remove?</button>
                    : <button type="button" aria-label={`Remove ${nm}`} title="Remove" onClick={() => setDel(r.id!)} className="w-9 h-9 grid place-items-center rounded-full border border-primary/15 bg-white hover:border-[#C9584A] hover:text-[#C9584A]"><Trash2 className="w-3.5 h-3.5" /></button>}
                </div></td>
              </tr>);
          })}</tbody></table></div>
      )}
    </Panel>
  );
}
