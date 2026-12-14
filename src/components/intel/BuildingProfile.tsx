import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, BarChart, Bar, Legend } from 'recharts';
import { getBuilding, loadBuildings, Building, fmt, datasetFor, ratesFor, scenario, suggestedSavingsPct, suggestedCost, FinInputs, LENSES, Lens, lensScore, measuresFor, toCsv, download } from '../../lib/intel';
import { getBuildingPermits, getCookCountyProperty, BuildingPermit, CookCountyProperty } from '../../services/chicagoData';
import { addRecord, updateRecord, RecordBase } from '../../lib/backend';
import { AppPage, Panel, Stat, ScorePill, ConfDot, Tag, SmallBtn, inputCls, AddToPortfolio, Toast, useSession, useRecords, openInDashboard, SAMPLE_NOTE, GOOD } from './ui';
import { Eyebrow, INK, ACCENT } from '../brand';
import { ArrowLeft, LayoutDashboard, FileText, Filter, Check, Download, ExternalLink, Info } from '../../icons';

const TABS = ['Overview', 'Property', 'Energy', 'Emissions', 'History', 'Opportunities', 'Financials', 'Sources', 'Activity'] as const;
type TabName = typeof TABS[number];
export const STAGES = ['Discovered', 'Researching', 'Contacted', 'Meeting set', 'Audit / proposal', 'Won', 'Lost'];

const axis = { fontSize: 11, fill: 'rgba(8,46,41,.55)' };

function Row({ k, v, note }: { k: string; v: React.ReactNode; note?: React.ReactNode }) {
  return <div className="grid grid-cols-[minmax(0,180px)_1fr] gap-4 py-2.5 border-b border-primary/5 text-sm"><span className="text-primary/50">{k}</span><span className="text-primary">{v}{note && <span className="block text-xs text-primary/45 mt-0.5">{note}</span>}</span></div>;
}

function Bars({ b }: { b: Building }) {
  return (
    <div className="space-y-4">
      {b.signals.map((s) => (
        <div key={s.key}>
          <div className="flex justify-between text-sm"><span className="text-primary">{s.label}</span><span className="tabular-nums text-primary/60">{s.points} / {s.max}</span></div>
          <div className="h-2 rounded-full bg-primary/[0.07] mt-1.5 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(s.points / s.max) * 100}%`, background: s.points / s.max > 0.6 ? ACCENT : INK }} /></div>
          <p className="text-xs text-primary/55 mt-1.5 leading-relaxed">{s.available ? s.evidence : <span className="italic">{s.evidence}</span>}</p>
        </div>
      ))}
    </div>
  );
}


function Lanes({ b }: { b: Building }) {
  const ms = measuresFor(b);
  if (!ms.length) return <Panel title="Fixes"><p className="text-sm text-primary/60">No fuel use reported for this building, so fixes cannot be priced from public data. Upload 12 months of bills in the dashboard.</p></Panel>;
  const lane = (l: 'quick' | 'capital') => ms.filter((m) => m.lane === l);
  const yrs = (v: number) => Number.isFinite(v) ? (v < 1 ? '< 1' : fmt.one(v)) : 'n/a';
  return (
    <Panel title="Fixes for this building" note="Priced from this building's reported fuel use at typical rates. Ranges, not quotes. Savings overlap, so never add them up." right={<Link to="/upgrades" className="text-xs underline">All upgrades</Link>}>
      <div className="grid lg:grid-cols-2 gap-5">
        {(['quick', 'capital'] as const).map((l) => (
          <div key={l}>
            <p className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50 mb-3">{l === 'quick' ? 'Lane 1 · Quick wins' : 'Lane 2 · Capital projects'}</p>
            {lane(l).length === 0 && <p className="text-sm text-primary/50">None suggested by the public data.</p>}
            <div className="space-y-3">{lane(l).map((m) => (
              <div key={m.key} className="rounded-xl border border-primary/10 bg-white p-4" style={l === 'quick' ? { borderLeft: `3px solid ${GOOD}` } : { borderLeft: `3px solid ${ACCENT}` }}>
                <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{m.name}</p><Tag tone={m.basis === 'cited' ? 'public' : 'modeled'}>{m.basis === 'cited' ? 'Cited range' : 'Civic assumption'}</Tag></div>
                <div className="grid grid-cols-3 gap-3 mt-3 text-sm tabular-nums">
                  <div><p className="text-[10px] font-geist-mono uppercase tracking-wider text-primary/45">Saves / yr</p>{fmt.money(m.sav[0])} to {fmt.money(m.sav[1])}</div>
                  <div><p className="text-[10px] font-geist-mono uppercase tracking-wider text-primary/45">Cost</p>{fmt.money(m.costUsd[0])} to {fmt.money(m.costUsd[1])}</div>
                  <div><p className="text-[10px] font-geist-mono uppercase tracking-wider text-primary/45">Payback</p>{yrs(m.pay[0])} to {yrs(m.pay[1])} yrs</div>
                </div>
                {m.sources.length > 0 && <p className="text-xs text-primary/45 mt-2">{m.sources.map((x, i) => <span key={x.url}>{i ? ' · ' : ''}<a href={x.url} target="_blank" rel="noopener noreferrer" className="underline">{x.label}</a></span>)}</p>}
              </div>
            ))}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function Financials({ b }: { b: Building }) {
  const [i, setI] = useState<FinInputs>({ ...ratesFor(b.city), savingsPct: suggestedSavingsPct(b), costPerSqFt: suggestedCost(b) });
  const r = scenario(b, i);
  const field = (k: keyof FinInputs, label: string, step: number, suffix = '', scale = 1) => (
    <label className="block">
      <span className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">{label}</span>
      <div className="flex items-center gap-2 mt-1"><input type="number" step={step} value={+(i[k] * scale).toFixed(4)} onChange={(e) => setI({ ...i, [k]: (parseFloat(e.target.value) || 0) / scale })} className={`${inputCls} w-full`} />{suffix && <span className="text-xs text-primary/50 w-10">{suffix}</span>}</div>
    </label>
  );
  const grid = [-20, 0, 20].map((ds) => [-20, 0, 20].map((dc) => {
    const x = scenario(b, { ...i, savingsPct: i.savingsPct * (1 + ds / 100), costPerSqFt: i.costPerSqFt * (1 + dc / 100) });
    return x.payback;
  }));
  if (!b.annualCost) return <Panel title="Financial scenario"><p className="text-sm text-primary/60">This building has no reported fuel use, so there is nothing to model from public data. Upload bills from the dashboard to model it.</p></Panel>;
  return (
    <div className="grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-5">
      <Panel title="Assumptions" note={`Edit any value. Defaults are typical ${b.cityName} commercial rates and a mid-range retrofit cost.`}>
        <div className="grid grid-cols-2 gap-4">
          {field('elecRate', 'Electricity $/kWh', 0.005)}
          {field('gasRate', 'Gas $/therm', 0.05)}
          {field('savingsPct', 'Savings', 1, '%')}
          {field('costPerSqFt', 'Retrofit $/sq ft', 0.5)}
          {field('incentivePct', 'Incentives', 1, '%')}
          {field('discount', 'Discount rate', 0.5, '%', 100)}
          {field('years', 'Horizon', 1, 'years')}
        </div>
        <p className="text-xs text-primary/50 mt-4 leading-relaxed">Suggested savings of {suggestedSavingsPct(b)}% closes the gap to the peer median ({fmt.one(b.peerMedian)} kBtu/sq ft), held between 8% and 30%. Suggested cost scales with depth: about $0.25 per sq ft for each point of savings (${suggestedCost(b).toFixed(2)}/sq ft here), from tune-ups to deep retrofits. Incentives vary by program and are not confirmed for this building.</p>
      </Panel>
      <div className="space-y-5">
        <Panel title="Scenario" right={<Tag tone="modeled">Modeled</Tag>}>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
            <Stat label="Energy spend / yr" value={fmt.money(r.cost)} />
            <Stat label="Savings / yr" value={fmt.money(r.savings)} tone="green" />
            <Stat label="Net project cost" value={fmt.money(r.net)} sub={`${fmt.money(r.capex)} before incentives`} />
            <Stat label="Simple payback" value={Number.isFinite(r.payback) ? `${fmt.one(r.payback)} yrs` : 'n/a'} tone="orange" />
            <Stat label={`NPV, ${i.years} yrs`} value={fmt.money(r.npv)} sub={r.npv < 0 ? 'Negative at these inputs' : undefined} />
            <Stat label="Lifetime ROI" value={`${Math.round(r.roi)}%`} sub={r.ghgCut ? `${fmt.int(r.ghgCut)} tCO2e/yr less` : undefined} />
          </div>
        </Panel>
        <Panel title="Sensitivity: payback in years" note="Rows change savings, columns change project cost, by 20% either way.">
          <table className="w-full text-sm text-center tabular-nums">
            <thead><tr className="text-primary/50 text-xs"><th className="text-left font-normal p-2">Savings \ cost</th><th className="font-normal p-2">−20%</th><th className="font-normal p-2">as set</th><th className="font-normal p-2">+20%</th></tr></thead>
            <tbody>{grid.map((row, ri) => <tr key={ri} className="border-t border-primary/5"><td className="text-left text-primary/60 p-2 text-xs">{['−20%', 'as set', '+20%'][ri]}</td>{row.map((v, ci) => <td key={ci} className="p-2" style={ri === 1 && ci === 1 ? { color: ACCENT, fontWeight: 600 } : {}}>{Number.isFinite(v) ? fmt.one(v) : 'n/a'}</td>)}</tr>)}</tbody>
          </table>
        </Panel>
        <p className="text-xs text-primary/50">{SAMPLE_NOTE} Bills or interval data replace these assumptions with the building's real numbers.</p>
      </div>
    </div>
  );
}

const TEMPLATES: [string, (b: Building) => [string, string]][] = [
  ['First note to an owner or manager', (b) => [`${b.name}: what the City's energy data shows`, `Hello,\n\nI looked at the energy data ${b.name} reports to the city. In ${b.latestYear} it used ${b.eui ? `${b.eui.toFixed(1)} kBtu per sq ft, against a median of ${b.peerMedian?.toFixed(1)} for ${b.peerGroup.toLowerCase()}` : 'energy that I could not yet compare'}.${b.trendPct != null ? ` Over recent years its use per sq ft changed ${b.trendPct > 0 ? '+' : ''}${b.trendPct.toFixed(1)}% a year.` : ''}\n\nPublic data cannot say why, and it may have a good reason. Would a 20-minute call be useful to see whether there is something worth checking with 12 months of bills?\n\nBest,\n`]],
  ['Follow-up after a call', (b) => [`${b.name}: next step`, `Hello,\n\nThank you for the time today. As discussed, the next step for ${b.name} is to confirm the numbers with 12 months of utility bills, so that any estimate rests on the building's real use and rates rather than the City record alone.\n\nBest,\n`]],
];

function EmailDraft({ b, contact }: { b: Building; contact: string }) {
  const [k, setK] = useState(0);
  const [subj, body] = TEMPLATES[k][1](b);
  const email = (contact.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [''])[0];
  return (
    <div className="border-t border-dashed border-primary/15 pt-4 mt-1">
      <span className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">Draft an email</span>
      <div className="flex flex-wrap gap-2 mt-2">{TEMPLATES.map(([t], i) => <button key={t} onClick={() => setK(i)} className={`h-8 px-3 rounded-full text-xs border ${i === k ? 'text-white border-transparent' : 'border-primary/15 bg-white'}`} style={i === k ? { background: INK } : {}}>{t}</button>)}</div>
      <p className="text-xs text-primary/50 mt-2">Built from this building's City record only. Edit it before you send. Civic never sends email for you.</p>
      <a href={`mailto:${email}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`} className="inline-flex mt-3 h-9 px-4 items-center rounded-full border border-primary/20 bg-white text-[13px]">Open draft in your email{email ? ` to ${email}` : ''}</a>
    </div>
  );
}

function Activity({ b }: { b: Building }) {
  const session = useSession();
  const pipe = useRecords('pipeline', session);
  const ports = useRecords('portfolios', session);
  const rec = pipe.rows.find((r) => r.buildingId === b.id);
  const [note, setNote] = useState('');
  const [task, setTask] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  if (session === null) return <Panel title="Activity"><p className="text-sm text-primary/65">Track this building as an opportunity: stage, deal value, follow-ups, notes and tasks. Free with an account.</p><div className="mt-4 flex gap-2"><SmallBtn primary to="/signup">Create free account</SmallBtn><SmallBtn to="/login">Log in</SmallBtn></div></Panel>;
  const save = async (patch: Record<string, unknown>) => { await updateRecord('pipeline', rec!.id!, patch); pipe.reload(); };
  const inPorts = ports.rows.filter((p) => (p.buildingIds || []).includes(b.id));
  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <Panel title="Opportunity" note="Your private pipeline record for this building.">
        {!rec ? (
          <div><p className="text-sm text-primary/65">Not in your pipeline yet.</p><div className="mt-4"><SmallBtn primary onClick={async () => { await addRecord('pipeline', { buildingId: b.id, buildingName: b.name, address: b.address, score: b.score, stage: 'Discovered', dealValue: 0, nextFollowUp: '', contact: '', notes: [], tasks: [], status: 'open' }); pipe.reload(); setMsg('Added to pipeline'); }}>Add to pipeline</SmallBtn></div></div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><span className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">Stage</span>
              <div className="flex flex-wrap gap-1.5 mt-1.5">{STAGES.map((s) => <button key={s} onClick={() => save({ stage: s })} className={`h-8 px-3 rounded-full text-xs border ${rec.stage === s ? 'text-white border-transparent' : 'border-primary/15 bg-white'}`} style={rec.stage === s ? { background: INK } : {}}>{s}</button>)}</div></div>
            <label><span className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">Deal value $</span><input type="number" defaultValue={rec.dealValue || ''} onBlur={(e) => save({ dealValue: +e.target.value || 0 })} className={`${inputCls} w-full mt-1`} /></label>
            <label><span className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">Next follow-up</span><input type="date" defaultValue={rec.nextFollowUp || ''} onChange={(e) => save({ nextFollowUp: e.target.value })} className={`${inputCls} w-full mt-1`} /></label>
            <label className="col-span-2"><span className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">Company (owner or manager)</span><input defaultValue={rec.company || ''} onBlur={(e) => save({ company: e.target.value })} placeholder="As you confirmed it, not guessed" className={`${inputCls} w-full mt-1`} /></label>
            <label className="col-span-2"><span className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">Contact (who you spoke with)</span><input defaultValue={rec.contact || ''} onBlur={(e) => save({ contact: e.target.value })} placeholder="Name, role, email" className={`${inputCls} w-full mt-1`} /></label>
            <div className="col-span-2"><EmailDraft b={b} contact={rec.contact || ''} /></div>
          </div>
        )}
        {inPorts.length > 0 && <p className="text-xs text-primary/50 mt-5">In your portfolios: {inPorts.map((p) => p.name).join(', ')}</p>}
      </Panel>
      {rec && (
        <Panel title="Notes and tasks">
          <form onSubmit={async (e) => { e.preventDefault(); if (!task.trim()) return; await save({ tasks: [...(rec.tasks || []), { text: task.trim(), done: false }] }); setTask(''); }} className="flex gap-2"><input value={task} onChange={(e) => setTask(e.target.value)} placeholder="Add a task" className={`${inputCls} flex-1`} /><button type="submit" className="h-10 px-4 rounded-full border border-primary/20 bg-white text-[13px]">Add</button></form>
          <ul className="mt-3 space-y-1">{(rec.tasks || []).map((t: any, k: number) => <li key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={t.done} onChange={() => save({ tasks: rec.tasks.map((x: any, j: number) => j === k ? { ...x, done: !x.done } : x) })} className="accent-[#082E29]" /><span className={t.done ? 'line-through text-primary/40' : ''}>{t.text}</span></li>)}</ul>
          <form onSubmit={async (e) => { e.preventDefault(); if (!note.trim()) return; await save({ notes: [{ at: new Date().toISOString(), text: note.trim() }, ...(rec.notes || [])] }); setNote(''); }} className="mt-5 flex gap-2"><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" className={`${inputCls} flex-1`} /><button type="submit" className="h-10 px-4 rounded-full border border-primary/20 bg-white text-[13px]">Save</button></form>
          <ul className="mt-3 space-y-2">{(rec.notes || []).map((n: any, k: number) => <li key={k} className="text-sm border-l border-dashed border-primary/20 pl-3"><p className="text-xs text-primary/45">{new Date(n.at).toLocaleString()}</p>{n.text}</li>)}</ul>
        </Panel>
      )}
      <Toast msg={msg} onClose={() => setMsg(null)} />
    </div>
  );
}

function Sources({ b }: { b: Building }) {
  const [permits, setPermits] = useState<BuildingPermit[] | null>(null);
  useEffect(() => { if (b.city !== 'chicago') { setPermits([]); return; } getBuildingPermits(b.latest.address, 25).then(setPermits).catch(() => setPermits([])); }, [b.id]);
  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <Panel title="Where every number comes from">
        <Row k="Energy, area, type" v={<a className="underline" href={datasetFor(b.city).url} target="_blank" rel="noopener noreferrer">{datasetFor(b.city).publisher}, {datasetFor(b.city).name}</a>} note={`${datasetFor(b.city).cadence} Records for this building: ${b.history.map((h) => h.year).join(', ')}.`} />
        <Row k="City record IDs" v={<span className="font-geist-mono text-xs">{b.history.map((h) => `${h.year}-${b.id}`).join(' · ')}</span>} />
        <Row k="Freshness" v={`Latest energy year ${b.latestYear}`} note="Each city releases a year's data in the following year." />
        {b.city === 'chicago' && <Row k="Permits" v={<a className="underline" href="https://data.cityofchicago.org/Buildings/Building-Permits/ydr8-5enu" target="_blank" rel="noopener noreferrer">City of Chicago, Building Permits</a>} note="Live lookup by street address. Updated daily by the City." />}
        <Row k="Spend and savings" v={<>Civic model <Tag tone="modeled">modeled</Tag></>} note={`Typical ${b.cityName} commercial rates. See Methodology.`} />
        <Row k="Opportunity score" v={<Link to="/methodology" className="underline">Civic scoring v1</Link>} note="Five public signals, each shown with its evidence." />
      </Panel>
      <div className="space-y-5">
        <Panel title="Data completeness" right={<span className="font-geist text-xl">{b.completenessPct}%</span>}>
          <ul className="space-y-2">{b.completeness.map((c) => <li key={c.field} className="flex items-start gap-3 text-sm"><span className="mt-0.5 w-4 h-4 rounded-full grid place-items-center text-[10px] text-white shrink-0" style={{ background: c.ok ? GOOD : 'rgba(8,46,41,.25)' }}>{c.ok ? '✓' : '·'}</span><span className="flex-1">{c.field}<span className="block text-xs text-primary/45">{c.note}</span></span></li>)}</ul>
        </Panel>
        {b.city === 'chicago' && <Panel title="Recent permits at this address" note="Use these to check whether work was already done before assuming an opportunity.">
          {permits === null && <p className="text-sm text-primary/50">Checking City permits…</p>}
          {permits?.length === 0 && <p className="text-sm text-primary/55">No permits found for this address, or the City's service did not answer. Check the permits portal directly before relying on this.</p>}
          <ul className="divide-y divide-primary/5">{permits?.slice(0, 10).map((p, k) => <li key={k} className="py-2 text-sm"><p className="text-xs text-primary/45">{p.issue_date?.slice(0, 10) || 'No date'} · {p.permit_type?.replace('PERMIT - ', '')}{p.reported_cost ? ` · ${fmt.money(+p.reported_cost)}` : ''}</p><p className="line-clamp-2">{p.work_description || 'No description'}</p></li>)}</ul>
        </Panel>}
      </div>
    </div>
  );
}

function Property({ b }: { b: Building }) {
  const [parcel, setParcel] = useState<CookCountyProperty | null | undefined>(undefined);
  useEffect(() => { if (b.city !== 'chicago') { setParcel(null); return; } getCookCountyProperty(b.latest.address).then(setParcel).catch(() => setParcel(null)); }, [b.id]);
  return (
    <Panel title="Building identity">
      <Row k="Civic building ID" v={<span className="font-geist-mono">{b.civicId}</span>} note="Canonical ID. Stays the same across years and sources." />
      <Row k="City benchmarking ID" v={<span className="font-geist-mono">{b.id}</span>} />
      {b.city === 'chicago' && <Row k="Parcel PIN" v={parcel === undefined ? 'Looking up…' : parcel?.pin ? <span className="font-geist-mono">{parcel.pin}</span> : 'Not matched'} note="Matched by address against Cook County records. Check before relying on it." />}
      <Row k="Standardized address" v={`${b.address}${b.city === 'chicago' ? ', Chicago, IL' : ''} ${b.zip}`} />
      <Row k="City" v={b.cityName} />
      <Row k={b.city === 'chicago' ? 'Community area' : 'Area'} v={b.area || 'n/a'} />
      <Row k="Primary use" v={b.type} />
      <Row k="Gross floor area" v={`${fmt.int(b.sqft)} sq ft`} />
      <Row k="Year built" v={b.yearBuilt ?? 'n/a'} />
      <Row k="Buildings on the record" v={(b.latest as any).of_buildings || '1'} />
      <Row k="Location" v={b.lat ? `${b.lat.toFixed(5)}, ${b.lon?.toFixed(5)}` : 'n/a'} />
      <Row k="Ownership" v="Not shown" note="Civic shows ownership only from lawful public sources, matched and verified. Not available yet." />
      <Row k="Reporting status" v={b.status} note={b.rating != null ? `Chicago Energy Rating ${b.rating} of 4 stars` : undefined} />
    </Panel>
  );
}

export function BuildingProfile() {
  const { id = '' } = useParams();
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const [b, setB] = useState<Building | null | undefined>(undefined);
  const [peers, setPeers] = useState<Building[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const tab = (TABS.find((t) => t.toLowerCase() === (sp.get('tab') || '').toLowerCase()) || 'Overview') as TabName;
  useEffect(() => {
    setB(undefined);
    getBuilding(id).then((x) => { setB(x); if (x) try { sessionStorage.setItem('civic:building', JSON.stringify(x.latest)); } catch { /* */ } });
    loadBuildings().then(setPeers);
  }, [id]);

  const similar = useMemo(() => !b ? [] : peers.filter((p) => p.type === b.type && p.id !== b.id && p.eui && Math.abs(Math.log(p.sqft / b.sqft)) < 0.4).sort((x, y) => Math.abs(x.sqft - b.sqft) - Math.abs(y.sqft - b.sqft)).slice(0, 3), [b, peers]);

  if (b === undefined) return <AppPage><div className="pt-32 max-w-[1400px] mx-auto px-8"><div className="h-10 w-80 bg-primary/5 rounded animate-pulse" /><div className="h-64 mt-8 bg-primary/5 rounded-2xl animate-pulse" /></div></AppPage>;
  if (!b) return <AppPage><div className="pt-36 pb-24 text-center"><Eyebrow>Building not found</Eyebrow><h1 className="font-geist text-3xl mt-3">No building with ID {id}</h1><div className="mt-6"><SmallBtn primary to="/explorer">Open the explorer</SmallBtn></div></div></AppPage>;

  const hist = b.history.map((h) => ({ year: h.year, EUI: h.eui || null, 'Weather-normalized': h.wnEui || null, GHG: h.ghg, Intensity: h.ghg && b.sqft ? +(h.ghg * 1000 / b.sqft).toFixed(2) : null, star: h.star, Electricity: Math.round(h.elec / 1000), Gas: Math.round(h.gas / 1000), Steam: Math.round(h.steam / 1000) }));

  return (
    <AppPage>
      <div className="pt-20 md:pt-24 pb-6 border-b border-dashed border-primary/20">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8">
          <Link to="/explorer" className="inline-flex items-center gap-2 text-sm text-primary/60 hover:text-primary"><ArrowLeft className="w-4 h-4" />Explorer</Link>
          <div className="flex flex-wrap items-end justify-between gap-6 mt-4">
            <div>
              <Eyebrow>{b.civicId} · {b.type}</Eyebrow>
              <h1 className="font-geist text-[34px] md:text-[46px] leading-[1.05] tracking-[-0.025em] mt-2">{b.name}</h1>
              <p className="text-primary/60 mt-2">{b.address}{b.city === 'chicago' ? ', Chicago' : ''} {b.zip} · {b.area} · {fmt.int(b.sqft)} sq ft{b.yearBuilt ? ` · built ${b.yearBuilt}` : ''}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <SmallBtn primary onClick={() => openInDashboard(b)}><LayoutDashboard className="w-4 h-4" />Open dashboard</SmallBtn>
              <AddToPortfolio ids={[b.id]} onDone={setToast} />
              <SmallBtn to={`/compare?ids=${[b.id, ...similar.map((s) => s.id)].join(',')}`}><Filter className="w-4 h-4" />Compare with peers</SmallBtn>
              <SmallBtn onClick={() => download(`${b.civicId}.csv`, toCsv([b]))}><Download className="w-4 h-4" />CSV</SmallBtn>
              <SmallBtn to={`/report/building/${b.id}`}><FileText className="w-4 h-4" />Data sheet</SmallBtn>
              <SmallBtn to={`/check?city=${b.city === 'wa' ? 'wa' : b.city}`}><FileText className="w-4 h-4" />Check fines</SmallBtn>
            </div>
          </div>
          <div role="tablist" className="flex gap-1 mt-7 overflow-x-auto -mb-6 pb-px">
            {TABS.map((t) => <button role="tab" aria-selected={t === tab} key={t} onClick={() => setSp(t === 'Overview' ? {} : { tab: t.toLowerCase() }, { replace: true })} className={`h-10 px-4 font-geist-mono text-[12px] uppercase tracking-[0.1em] border-b-2 whitespace-nowrap ${t === tab ? 'border-[#FF7500] text-primary' : 'border-transparent text-primary/50 hover:text-primary'}`}>{t}</button>)}
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-8">
        {tab === 'Overview' && (
          <div className="space-y-5">
            <Panel>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
                <Stat label="Opportunity score" value={<ScorePill score={b.score} />} sub="Worth investigating, not proof" />
                <Stat label="EUI, kBtu/sq ft" value={fmt.one(b.eui)} sub={`Peer median ${fmt.one(b.peerMedian)}`} tone={b.percentile != null && b.percentile >= 60 ? 'orange' : undefined} />
                <Stat label="Peer percentile" value={b.percentile != null ? `${b.percentile}th` : 'n/a'} sub={`of ${b.peerCount.toLocaleString()} ${b.peerGroup === b.type ? 'same-type' : ''} buildings`} />
                <Stat label="Energy spend / yr" value={fmt.money(b.annualCost)} sub={<Tag tone="modeled">modeled</Tag>} />
                <Stat label="Trend / yr" value={fmt.pct(b.trendPct)} sub="Weather-normalized" tone={b.trendPct != null && b.trendPct > 2 ? 'orange' : b.trendPct != null && b.trendPct < -2 ? 'green' : undefined} />
                <Stat label="Confidence" value={<ConfDot c={b.confidence} />} sub={`${b.completenessPct}% of key data present`} />
              </div>
            </Panel>
            <div className="grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-5">
              <Panel title="Why this score" note="Five public signals. Each shows its evidence."><Bars b={b} /></Panel>
              <div className="space-y-5">
                <Panel title="Recommended next steps" right={<button onClick={() => setSp({ tab: 'opportunities' }, { replace: true })} className="text-xs underline">Quick wins and capital projects</button>}><ol className="space-y-3">{b.nextSteps.map((s, k) => <li key={k} className="flex gap-3 text-sm"><span className="font-geist-mono text-xs text-primary/40 mt-0.5">0{k + 1}</span>{s}</li>)}</ol></Panel>
                <Panel title="Worth investigating" note="Categories suggested by fuel mix, age and trend. Not conclusions."><div className="flex flex-wrap gap-2">{b.categories.map((c) => <span key={c} className="rounded-full border border-primary/15 bg-white px-3 py-1 text-xs">{c}</span>)}</div></Panel>
                <Panel title="Confidence" note={`${b.confidence}: what would raise it`}><ul className="text-sm text-primary/65 list-disc pl-5 space-y-1">{b.confidenceWhy.map((w) => <li key={w}>{w}</li>)}</ul></Panel>
              </div>
            </div>
            {similar.length > 0 && <Panel title="Similar buildings" note="Same type, similar size"><div className="grid md:grid-cols-3 gap-3">{similar.map((s) => <Link key={s.id} to={`/building/${s.id}`} className="rounded-xl border border-primary/10 p-4 hover:bg-primary/[0.03]"><p className="font-medium text-sm">{s.name}</p><p className="text-xs text-primary/50">{fmt.int(s.sqft)} sq ft · EUI {fmt.one(s.eui)}</p><div className="mt-2"><ScorePill score={s.score} small /></div></Link>)}</div></Panel>}
          </div>
        )}

        {tab === 'Property' && <Property b={b} />}

        {tab === 'Energy' && (
          <div className="grid lg:grid-cols-2 gap-5">
            <Panel title="Energy use intensity by year" note={`kBtu per sq ft. Dashed line is the ${b.peerGroup} median.`}>
              <div className="h-72"><ResponsiveContainer><LineChart data={hist}><CartesianGrid stroke="rgba(8,46,41,.06)" vertical={false} /><XAxis dataKey="year" tick={axis} /><YAxis tick={axis} width={40} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />{b.peerMedian && <ReferenceLine y={b.peerMedian} stroke={ACCENT} strokeDasharray="4 4" />}<Line dataKey="EUI" stroke="rgba(8,46,41,.35)" dot={false} connectNulls /><Line dataKey="Weather-normalized" stroke={INK} strokeWidth={2} dot={{ r: 2 }} connectNulls /></LineChart></ResponsiveContainer></div>
            </Panel>
            <Panel title="Fuel use by year" note="Thousand kBtu (MMBtu)">
              <div className="h-72"><ResponsiveContainer><BarChart data={hist}><CartesianGrid stroke="rgba(8,46,41,.06)" vertical={false} /><XAxis dataKey="year" tick={axis} /><YAxis tick={axis} width={50} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} /><Bar dataKey="Electricity" stackId="a" fill={INK} /><Bar dataKey="Gas" stackId="a" fill={ACCENT} /><Bar dataKey="Steam" stackId="a" fill="#C9D1BC" /></BarChart></ResponsiveContainer></div>
            </Panel>
            <Panel title="ENERGY STAR score by year" note="1 to 100. 50 is the national median for the type.">
              <div className="h-56"><ResponsiveContainer><LineChart data={hist}><CartesianGrid stroke="rgba(8,46,41,.06)" vertical={false} /><XAxis dataKey="year" tick={axis} /><YAxis domain={[0, 100]} tick={axis} width={30} /><Tooltip /><ReferenceLine y={50} stroke="rgba(8,46,41,.3)" strokeDasharray="4 4" /><Line dataKey="star" name="ENERGY STAR" stroke={GOOD} strokeWidth={2} connectNulls /></LineChart></ResponsiveContainer></div>
            </Panel>
            <Panel title="Peer position"><Row k="Peer group" v={b.peerGroup} note={`${b.peerCount.toLocaleString()} buildings with energy data`} /><Row k="25th percentile EUI" v={fmt.one(b.peerP25)} /><Row k="Median EUI" v={fmt.one(b.peerMedian)} /><Row k="This building" v={fmt.one(b.eui)} note={b.percentile != null ? `Uses more per sq ft than ${b.percentile}% of peers` : undefined} /></Panel>
          </div>
        )}

        {tab === 'Emissions' && (
          <div className="grid lg:grid-cols-2 gap-5">
            <Panel title="Total emissions by year" note="Metric tons CO2e, as reported">
              <div className="h-72"><ResponsiveContainer><BarChart data={hist}><CartesianGrid stroke="rgba(8,46,41,.06)" vertical={false} /><XAxis dataKey="year" tick={axis} /><YAxis tick={axis} width={50} /><Tooltip /><Bar dataKey="GHG" name="tCO2e" fill={INK} radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
            </Panel>
            <Panel title="Emissions intensity" note="kg CO2e per sq ft">
              <div className="h-72"><ResponsiveContainer><LineChart data={hist}><CartesianGrid stroke="rgba(8,46,41,.06)" vertical={false} /><XAxis dataKey="year" tick={axis} /><YAxis tick={axis} width={40} /><Tooltip /><Line dataKey="Intensity" stroke={ACCENT} strokeWidth={2} connectNulls /></LineChart></ResponsiveContainer></div>
            </Panel>
            <p className="text-xs text-primary/50 lg:col-span-2">Emissions are the figures each owner reported through ENERGY STAR Portfolio Manager. A savings scenario's emissions cut is shown in the Financials tab, and is modeled.</p>
          </div>
        )}

        {tab === 'History' && (
          <Panel title="Every reported year">
            <div className="overflow-x-auto"><table className="w-full text-sm min-w-[720px]"><thead className="text-left text-primary/50 font-geist-mono text-[10px] uppercase tracking-[0.14em]"><tr className="border-b border-primary/10">{['Year', 'Status', 'Site EUI', 'Weather-norm. EUI', 'ENERGY STAR', 'GHG tCO2e', 'Chicago rating'].map((h) => <th key={h} className="p-3 font-normal">{h}</th>)}</tr></thead>
              <tbody>{[...b.history].reverse().map((h) => <tr key={h.year} className="border-b border-primary/5 tabular-nums"><td className="p-3">{h.year}</td><td className="p-3 text-primary/65">{h.status}</td><td className="p-3">{fmt.one(h.eui)}</td><td className="p-3">{fmt.one(h.wnEui)}</td><td className="p-3">{h.star ?? 'n/a'}</td><td className="p-3">{fmt.int(h.ghg)}</td><td className="p-3">{h.rating ?? 'n/a'}</td></tr>)}</tbody></table></div>
          </Panel>
        )}

        {tab === 'Opportunities' && <div className="mb-5"><Lanes b={b} /></div>}
        {tab === 'Opportunities' && (
          <div className="grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-5">
            <div className="space-y-5"><Panel title={`Opportunity score: ${b.score} of 100`} note="A high score says this building is worth a closer look. Poor performance alone does not prove a retrofit will pay."><Bars b={b} /></Panel>
              <Panel title="Score by customer lens" note="The same five signals, weighted for the work each customer does. Choose a lens in the explorer."><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{(Object.keys(LENSES) as Lens[]).map((k) => <div key={k}><p className="font-geist-mono text-[10px] uppercase tracking-[0.14em] text-primary/50">{LENSES[k].label}</p><div className="mt-2"><ScorePill score={lensScore(b, k)} /></div><p className="text-xs text-primary/45 mt-1">{LENSES[k].note}</p></div>)}</div></Panel></div>
            <div className="space-y-5">
              <Panel title="Upgrade categories to investigate"><ul className="space-y-2 text-sm">{b.categories.map((c) => <li key={c} className="flex gap-2"><Check className="w-4 h-4 shrink-0" />{c}</li>)}</ul></Panel>
              <Panel title="Next steps"><ol className="space-y-3 text-sm">{b.nextSteps.map((s, k) => <li key={k} className="flex gap-3"><span className="font-geist-mono text-xs text-primary/40 mt-0.5">0{k + 1}</span>{s}</li>)}</ol></Panel>
              <Panel title="Incentives"><p className="text-sm text-primary/65">The local utilities run business efficiency programs, and most of these cities offer PACE financing. Eligibility depends on the project, so Civic confirms programs when a scope exists. <button onClick={() => openInDashboard(b)} className="underline">See the ranked fixes with rebates in the dashboard.</button></p></Panel>
            </div>
          </div>
        )}

        {tab === 'Financials' && <Financials b={b} />}
        {tab === 'Sources' && <Sources b={b} />}
        {tab === 'Activity' && <Activity b={b} />}
      </div>
      <Toast msg={toast} onClose={() => setToast(null)} />
    </AppPage>
  );
}

export default BuildingProfile;
