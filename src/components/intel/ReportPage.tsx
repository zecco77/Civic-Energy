import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { loadBuildings, Building, fmt, DATASET, datasetFor } from '../../lib/intel';
import { listRecords, RecordBase, getMyTeam, teamList, Branding } from '../../lib/backend';
import { useSession } from './ui';
import { alertsFor } from './PortfoliosPage';
import { INK, ACCENT, PAPER } from '../brand';
import { Logo } from '../Logo';

/* The team's branding, when the signed-in person is on a team that has set it. */
function useBranding(session: any) {
  const [b, setB] = useState<Branding | null>(null);
  useEffect(() => { if (session) getMyTeam().then((t) => setB(t?.branding || null)).catch(() => {}); }, [session]);
  return b;
}
function BrandHead({ brand, kind, date }: { brand: Branding | null; kind: string; date: string }) {
  return (
    <>
      <div className="flex items-start justify-between gap-6">
        {brand ? (brand.logo ? <img src={brand.logo} alt={brand.firm} className="h-10 w-auto max-w-[200px] object-contain" /> : <p className="font-geist text-2xl" style={{ color: brand.color }}>{brand.firm}</p>) : <Logo className="h-9 w-auto" />}
        <p className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/50 text-right">{kind}<br />{date}</p>
      </div>
      {brand && <div className="h-1 rounded-full mt-6" style={{ background: brand.color }} />}
    </>
  );
}
function BrandFoot({ brand }: { brand: Branding | null }) {
  if (!brand) return null;
  return <p className="text-[11px] text-primary/55 mt-6 pt-4 border-t border-primary/10">Prepared by {brand.firm}{brand.contact ? ` · ${brand.contact}` : ''}. Data and analysis by Civic Energy.</p>;
}

/* Printable portfolio report. Use the browser's Print, then Save as PDF. */
export function ReportPage() {
  const { id = '' } = useParams();
  const session = useSession();
  const [port, setPort] = useState<RecordBase | null | undefined>(undefined);
  const [all, setAll] = useState<Building[]>([]);
  useEffect(() => { loadBuildings().then(setAll); }, []);
  const brand = useBranding(session);
  useEffect(() => {
    if (session === null) { setPort(null); return; }
    if (!session) return;
    if (id.startsWith('team-')) getMyTeam().then((t) => (t ? teamList(t.id, 'portfolios') : [])).then((r) => setPort(r.find((p) => p.id === id.slice(5)) || null)).catch(() => setPort(null));
    else listRecords('portfolios').then((r) => setPort(r.find((p) => p.id === id) || null));
  }, [session, id]);
  const bs = useMemo(() => ((port?.buildingIds || []) as string[]).map((i) => all.find((b) => b.id === i)).filter(Boolean).sort((a: any, b: any) => b.score - a.score) as Building[], [port, all]);
  const alerts = alertsFor(bs);
  if (port === undefined || !all.length) return <div className="p-16 text-primary/60">Preparing report…</div>;
  if (!port) return <div className="p-16"><p>Report not found. <Link to="/portfolios" className="underline">Back to portfolios</Link></p></div>;
  const tot = { sqft: bs.reduce((s, b) => s + b.sqft, 0), cost: bs.reduce((s, b) => s + (b.annualCost || 0), 0), ghg: bs.reduce((s, b) => s + (b.ghg || 0), 0) };
  const high = bs.filter((b) => b.score >= 60);
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  return (
    <div className="min-h-screen text-primary" style={{ background: PAPER }}>
      <style>{`@media print { .no-print { display: none !important } body, html { background: #fff } .sheet { box-shadow: none !important; margin: 0 !important; max-width: none !important } tr { break-inside: avoid } }`}</style>
      <div className="no-print sticky top-0 z-10 flex items-center justify-between px-6 py-3 border-b border-primary/10" style={{ background: PAPER }}>
        <Link to={id.startsWith('team-') ? '/workspace' : `/portfolios?p=${id}`} className="text-sm underline">Back to portfolio</Link>
        <button onClick={() => window.print()} className="h-9 px-5 rounded-full text-white text-sm" style={{ background: INK }}>Print or save as PDF</button>
      </div>
      <div className="sheet max-w-[900px] mx-auto my-8 bg-white shadow-[0_20px_60px_rgba(8,46,41,0.08)] p-10 md:p-14">
        <BrandHead brand={brand} kind="Portfolio intelligence report" date={date} />
        <h1 className="font-geist text-4xl tracking-[-0.02em] mt-10">{port.name}</h1>
        <p className="text-primary/60 mt-2">{bs.length} buildings · {(tot.sqft / 1e6).toFixed(2)}M sq ft · prepared for {session?.name || 'you'}</p>

        <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/50 mt-10 border-b border-dashed border-primary/20 pb-2">Executive summary</h2>
        <p className="mt-4 leading-relaxed">This portfolio spends about <b>{fmt.money(tot.cost)}</b> a year on energy (modeled at typical local commercial rates) and reported <b>{fmt.int(tot.ghg)} tCO2e</b> of emissions in the latest year. <b>{high.length}</b> of {bs.length} buildings score 60 or more for opportunity, which makes them first candidates for bills review and a walkthrough. {alerts.filter((a) => a.kind === 'Compliance').length ? `${alerts.filter((a) => a.kind === 'Compliance').length} have a City reporting status other than Submitted.` : 'All buildings show a Submitted status in the latest City record.'}</p>

        <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/50 mt-10 border-b border-dashed border-primary/20 pb-2">Buildings ranked by opportunity</h2>
        <table className="w-full text-[12px] mt-3">
          <thead className="text-left text-primary/50"><tr className="border-b border-primary/15">{['#', 'Building', 'Type', 'Sq ft', 'EUI / median', 'Spend', 'Trend', 'Score', 'Conf.'].map((h) => <th key={h} className="py-2 pr-2 font-normal">{h}</th>)}</tr></thead>
          <tbody>{bs.map((b, i) => <tr key={b.id} className="border-b border-primary/5 tabular-nums"><td className="py-2 pr-2">{i + 1}</td><td className="py-2 pr-2"><b className="font-medium">{b.name}</b><br /><span className="text-primary/50">{b.address} · {b.civicId}</span></td><td className="py-2 pr-2">{b.type}</td><td className="py-2 pr-2">{fmt.int(b.sqft)}</td><td className="py-2 pr-2">{fmt.one(b.eui)} / {fmt.one(b.peerMedian)}</td><td className="py-2 pr-2">{fmt.money(b.annualCost)}</td><td className="py-2 pr-2">{fmt.pct(b.trendPct)}</td><td className="py-2 pr-2" style={{ color: b.score >= 60 ? ACCENT : INK, fontWeight: 600 }}>{b.score}</td><td className="py-2">{b.confidence}</td></tr>)}</tbody>
        </table>

        <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/50 mt-10 border-b border-dashed border-primary/20 pb-2">Top opportunities: why they score</h2>
        {bs.slice(0, 3).map((b) => (
          <div key={b.id} className="mt-5">
            <p className="font-medium">{b.name} · {b.score}</p>
            <ul className="text-[13px] text-primary/70 mt-1 list-disc pl-5 space-y-0.5">{b.signals.filter((s) => s.points > 0).map((s) => <li key={s.key}><b className="font-medium text-primary">{s.label} ({s.points}/{s.max}).</b> {s.evidence}</li>)}</ul>
            <p className="text-[13px] mt-1"><span className="text-primary/50">Next:</span> {b.nextSteps[0]}</p>
          </div>
        ))}

        {alerts.length > 0 && <>
          <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/50 mt-10 border-b border-dashed border-primary/20 pb-2">Alerts</h2>
          <ul className="text-[13px] mt-3 space-y-1">{alerts.slice(0, 15).map((a, k) => <li key={k}><b className="font-medium">{a.b.name}</b> · {a.kind}: {a.text}</li>)}</ul>
        </>}

        <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/50 mt-10 border-b border-dashed border-primary/20 pb-2">Sources and method</h2>
        <p className="text-[12px] text-primary/65 mt-3 leading-relaxed">Energy use, floor area, type, ENERGY STAR scores and emissions: each city's public benchmarking data ({[...new Set(bs.map((b) => datasetFor(b.city).publisher))].join('; ')}), latest year each building reported. Spend is modeled from reported fuel use at $0.095/kWh electricity, $0.85/therm gas and $0.0085/kBtu district steam. The opportunity score (0 to 100) adds five public signals: gap to the same-type peer median, scale of spend, five-year trend, ENERGY STAR score and building age. A high score marks a building worth investigating; it does not prove a retrofit will pay. Bills or interval data replace modeled figures. Prepared by Civic Energy, civic-energy.com.</p>
        <BrandFoot brand={brand} />
      </div>
    </div>
  );
}

export default ReportPage;

/* One building's intelligence sheet: free with an account. The $149 report adds an analyst's review. */
export function BuildingSheet() {
  const { id = '' } = useParams();
  const session = useSession();
  const [b, setB] = useState<Building | null | undefined>(undefined);
  const brand = useBranding(session);
  useEffect(() => { loadBuildings().then((all) => setB(all.find((x) => x.id === id) || null)); }, [id]);
  if (session === undefined || b === undefined) return <div className="p-16 text-primary/60">Preparing data sheet…</div>;
  if (session === null) return <div className="min-h-screen grid place-items-center" style={{ background: PAPER }}><div className="text-center"><p className="font-geist text-2xl">Data sheets are free with an account.</p><div className="mt-5 flex gap-3 justify-center"><Link to="/signup" className="h-10 px-5 rounded-full text-white grid place-items-center text-sm" style={{ background: INK }}>Create free account</Link><Link to="/login" className="h-10 px-5 rounded-full border border-primary/20 grid place-items-center text-sm">Log in</Link></div></div></div>;
  if (!b) return <div className="p-16">Building not found. <Link to="/explorer" className="underline">Explorer</Link></div>;
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <tr className="border-b border-primary/5"><td className="py-1.5 pr-4 text-primary/55 w-56">{k}</td><td className="py-1.5">{v}</td></tr>;
  return (
    <div className="min-h-screen text-primary" style={{ background: PAPER }}>
      <style>{`@media print { .no-print { display: none !important } body, html { background: #fff } .sheet { box-shadow: none !important; margin: 0 !important; max-width: none !important } }`}</style>
      <div className="no-print sticky top-0 z-10 flex items-center justify-between px-6 py-3 border-b border-primary/10" style={{ background: PAPER }}>
        <Link to={`/building/${b.id}`} className="text-sm underline">Back to building</Link>
        <button onClick={() => window.print()} className="h-9 px-5 rounded-full text-white text-sm" style={{ background: INK }}>Print or save as PDF</button>
      </div>
      <div className="sheet max-w-[900px] mx-auto my-8 bg-white shadow-[0_20px_60px_rgba(8,46,41,0.08)] p-10 md:p-14 text-[13px]">
        <BrandHead brand={brand} kind="Building intelligence data sheet" date={date} />
        <p className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/50 mt-10">{b.civicId} · {b.type}</p>
        <h1 className="font-geist text-4xl tracking-[-0.02em] mt-2">{b.name}</h1>
        <p className="text-primary/60 mt-1">{b.address}{b.city === 'chicago' ? ', Chicago' : ''} {b.zip} · {b.area}</p>
        <div className="grid grid-cols-4 gap-4 mt-8 border-y border-dashed border-primary/20 py-5">
          {[['Opportunity score', `${b.score} / 100`], ['EUI vs peer median', `${fmt.one(b.eui)} / ${fmt.one(b.peerMedian)}`], ['Energy spend / yr', `${fmt.money(b.annualCost)} (modeled)`], ['Confidence', `${b.confidence}, ${b.completenessPct}% complete`]].map(([l, v]) => <div key={l}><p className="font-geist-mono text-[10px] uppercase tracking-[0.14em] text-primary/50">{l}</p><p className="font-geist text-xl mt-1">{v}</p></div>)}
        </div>
        <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/50 mt-8 border-b border-dashed border-primary/20 pb-2">Property</h2>
        <table className="w-full mt-2"><tbody>
          <Row k="City benchmarking ID" v={b.id} /><Row k="Floor area" v={`${fmt.int(b.sqft)} sq ft`} /><Row k="Year built" v={b.yearBuilt ?? 'n/a'} /><Row k="Peer group" v={`${b.peerGroup} (${b.peerCount.toLocaleString()} buildings)`} /><Row k="Latest City record" v={b.status} />
        </tbody></table>
        <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/50 mt-8 border-b border-dashed border-primary/20 pb-2">Reported history</h2>
        <table className="w-full mt-2 tabular-nums"><thead className="text-left text-primary/50"><tr>{['Year', 'Site EUI', 'Weather-norm. EUI', 'ENERGY STAR', 'GHG tCO2e'].map((h) => <th key={h} className="py-1.5 font-normal">{h}</th>)}</tr></thead>
          <tbody>{b.history.map((h) => <tr key={h.year} className="border-b border-primary/5"><td className="py-1.5">{h.year}</td><td>{fmt.one(h.eui)}</td><td>{fmt.one(h.wnEui)}</td><td>{h.star ?? 'n/a'}</td><td>{fmt.int(h.ghg)}</td></tr>)}</tbody></table>
        <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/50 mt-8 border-b border-dashed border-primary/20 pb-2">Why it scores {b.score}</h2>
        <ul className="mt-3 space-y-1.5">{b.signals.map((s) => <li key={s.key}><b className="font-medium">{s.label} ({s.points}/{s.max}).</b> <span className="text-primary/70">{s.evidence}</span></li>)}</ul>
        <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/50 mt-8 border-b border-dashed border-primary/20 pb-2">Next steps and data gaps</h2>
        <ol className="mt-3 list-decimal pl-5 space-y-1">{b.nextSteps.map((s) => <li key={s}>{s}</li>)}</ol>
        <p className="mt-3 text-primary/65">Missing: {b.completeness.filter((c) => !c.ok).map((c) => c.field).join(', ') || 'nothing in the public record'}.</p>
        <p className="text-[11px] text-primary/55 mt-10 leading-relaxed">Sources: {datasetFor(b.city).publisher}, {datasetFor(b.city).name} ({datasetFor(b.city).url}). Spend is modeled at typical {b.cityName} commercial rates. Public facts, modeled estimates and verified results are labeled separately. A high score marks a building worth investigating; it does not prove a retrofit will pay. Prepared by Civic Energy, civic-energy.com. A reviewed report, checked by a Civic analyst against the building's bills, is available for $149.</p>
        <BrandFoot brand={brand} />
      </div>
    </div>
  );
}
