import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { loadBuildings, Building, fmt, matches, toCsv, download } from '../../lib/intel';
import { AppPage, AppHeader, Panel, ScorePill, ConfDot, SmallBtn, inputCls, AddToPortfolio, Toast, Tag } from './ui';
import { X, Download, Plus } from '../../icons';
import { INK, ACCENT } from '../brand';

const COLORS = [INK, ACCENT, '#4F8A5B', '#8A6FB0'];

export function ComparePage() {
  const [sp, setSp] = useSearchParams();
  const [all, setAll] = useState<Building[]>([]);
  const [q, setQ] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => { loadBuildings().then(setAll); }, []);
  const ids = (sp.get('ids') || '').split(',').filter(Boolean).slice(0, 4);
  const rows = ids.map((id) => all.find((b) => b.id === id)).filter(Boolean) as Building[];
  const setIds = (n: string[]) => setSp(n.length ? { ids: n.join(',') } : {}, { replace: true });
  const hits = useMemo(() => q.length < 2 ? [] : all.filter((b) => matches(b, q) && !ids.includes(b.id)).slice(0, 6), [q, all, sp]);

  const years = Array.from(new Set(rows.flatMap((b) => b.history.map((h) => h.year)))).sort();
  const series = years.map((y) => { const o: any = { year: y }; rows.forEach((b) => { const h = b.history.find((x) => x.year === y); o[b.name] = h ? (h.wnEui || h.eui || null) : null; }); return o; });
  const best = (f: (b: Building) => number | null, low = true) => { const v = rows.map(f).filter((x): x is number => x != null); return v.length ? (low ? Math.min(...v) : Math.max(...v)) : null; };

  const metrics: [string, (b: Building) => React.ReactNode, ((b: Building) => number | null)?, boolean?][] = [
    ['Opportunity score', (b) => <ScorePill score={b.score} small />, (b) => b.score, false],
    ['Type', (b) => b.type],
    ['Floor area', (b) => `${fmt.int(b.sqft)} sq ft`],
    ['Year built', (b) => b.yearBuilt ?? 'n/a'],
    ['EUI, kBtu/sq ft', (b) => fmt.one(b.eui), (b) => b.eui, true],
    ['Peer median EUI', (b) => fmt.one(b.peerMedian)],
    ['Peer percentile', (b) => b.percentile != null ? `${b.percentile}th` : 'n/a'],
    ['Trend per year', (b) => fmt.pct(b.trendPct), (b) => b.trendPct, true],
    ['ENERGY STAR', (b) => b.star ?? 'n/a', (b) => b.star, false],
    ['GHG, tCO2e', (b) => fmt.int(b.ghg)],
    ['Energy spend / yr (modeled)', (b) => fmt.money(b.annualCost)],
    ['Spend per sq ft (modeled)', (b) => b.annualCost && b.sqft ? `$${(b.annualCost / b.sqft).toFixed(2)}` : 'n/a', (b) => b.annualCost && b.sqft ? b.annualCost / b.sqft : null, true],
    ['Confidence', (b) => <ConfDot c={b.confidence} />],
    ['Data completeness', (b) => `${b.completenessPct}%`],
  ];

  return (
    <AppPage>
      <AppHeader eyebrow="Compare · Free" title="Side by side, on the same public data." lead="Compare up to four buildings on energy, cost, trend and score. Green marks the better value in each row."
        right={<>{rows.length > 0 && <><AddToPortfolio ids={ids} onDone={setToast} /><SmallBtn onClick={() => download('civic-compare.csv', toCsv(rows))}><Download className="w-4 h-4" />CSV</SmallBtn></>}</>} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-8 space-y-5">
        {ids.length < 4 && (
          <div className="relative max-w-md">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Add a building: name, address or ZIP" className={`${inputCls} w-full`} aria-label="Add a building to compare" />
            {hits.length > 0 && <div className="absolute z-30 mt-1 w-full bg-white rounded-xl border border-primary/15 shadow-lg">{hits.map((b) => <button key={b.id} onClick={() => { setIds([...ids, b.id]); setQ(''); }} className="w-full text-left px-3 py-2 text-sm hover:bg-primary/5 flex items-center gap-2"><Plus className="w-4 h-4" /><span className="flex-1">{b.name}<span className="block text-xs text-primary/45">{b.address} · {b.type}</span></span></button>)}</div>}
          </div>
        )}
        {rows.length === 0 ? (
          <Panel><p className="text-sm text-primary/60">Add buildings above, or select several in the <Link to="/explorer" className="underline">explorer</Link> and press Compare.</p></Panel>
        ) : (<>
          <div className="overflow-x-auto rounded-2xl border border-primary/10 bg-white/70">
            <table className="w-full text-sm min-w-[720px]">
              <thead><tr className="border-b border-primary/10"><th className="p-4 text-left w-56" />{rows.map((b, i) => <th key={b.id} className="p-4 text-left align-top font-normal"><div className="flex items-start gap-2"><span className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0" style={{ background: COLORS[i] }} /><div className="flex-1"><Link to={`/building/${b.id}`} className="font-medium hover:underline">{b.name}</Link><p className="text-xs text-primary/50">{b.address}</p></div><button aria-label={`Remove ${b.name}`} onClick={() => setIds(ids.filter((x) => x !== b.id))}><X className="w-4 h-4" /></button></div></th>)}</tr></thead>
              <tbody>{metrics.map(([label, show, val, low]) => { const bv = val ? best(val, low) : null; return (
                <tr key={label} className="border-b border-primary/5"><td className="p-4 text-primary/55">{label}</td>{rows.map((b) => <td key={b.id} className="p-4 tabular-nums" style={val && bv != null && val(b) === bv && rows.length > 1 ? { color: '#4F8A5B', fontWeight: 600 } : {}}>{show(b)}</td>)}</tr>); })}</tbody>
            </table>
          </div>
          <Panel title="Weather-normalized EUI by year" note="kBtu per sq ft" right={<Tag tone="public">City data</Tag>}>
            <div className="h-72"><ResponsiveContainer><LineChart data={series}><CartesianGrid stroke="rgba(8,46,41,.06)" vertical={false} /><XAxis dataKey="year" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} width={40} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />{rows.map((b, i) => <Line key={b.id} dataKey={b.name} stroke={COLORS[i]} strokeWidth={2} dot={{ r: 2 }} connectNulls />)}</LineChart></ResponsiveContainer></div>
          </Panel>
        </>)}
      </div>
      <Toast msg={toast} onClose={() => setToast(null)} />
    </AppPage>
  );
}

export default ComparePage;
