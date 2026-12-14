import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadBuildings, Building, fmt, ratesFor, scenario, suggestedSavingsPct, suggestedCost } from '../../lib/intel';
import { listRecords } from '../../lib/backend';
import { AppPage, AppHeader, Panel, ScorePill, ConfDot, Tag, useSession } from './ui';
import { Send, Sparkles } from '../../icons';
import { INK } from '../brand';

/* A grounded assistant. Every answer is a query over the bundled City dataset:
   the records shown are the answer, and the optional written summary may only use them. */

type Col = [string, (b: Building) => React.ReactNode];
interface Answer { q: string; text: string; rows: Building[]; cols: Col[]; how: string; link?: [string, string]; summary?: string | null }

const TYPE_WORDS: [RegExp, string][] = [[/office/, 'Office'], [/hospital/, 'Hospital'], [/school|k-12/, 'K-12 School'], [/college|universit/, 'College/University'], [/hotel/, 'Hotel'], [/multi-?family|apartment|residential|condo/, 'Multifamily Housing'], [/warehouse/, 'Warehouse'], [/retail|store|mall/, 'Retail'], [/lab/, 'Laboratory'], [/senior|assisted/, 'Senior'], [/worship|church/, 'Worship'], [/data cent/, 'Data Center'], [/supermarket|grocery/, 'Supermarket']];

function findBuildings(all: Building[], text: string): Building[] {
  const t = text.toLowerCase();
  const ids = Array.from(t.matchAll(/\b(\d{6})\b/g)).map((m) => m[1]);
  const byId = all.filter((b) => ids.includes(b.id));
  if (byId.length) return byId;
  const parts = t.replace(/^(compare|explain|why does|what is|show|financials? for|payback for|scenario for)\s+/, '').split(/\s+(?:and|vs\.?|versus|with)\s+|,\s*/).map((s) => s.replace(/(score|opportunity|'s|\?|the building|building)/g, '').trim()).filter((s) => s.length > 2);
  const out: Building[] = [];
  for (const p of parts) {
    const STOP = new Set(['the', 'for', 'of', 'a', 'an', 'in', 'at', 'is', 'what', 'why', 'does', 'explain', 'score', 'show', 'me', 'payback', 'financials', 'scenario', 'on', 'to', 'and']);
    const words = p.split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
    if (!words.length) continue;
    let best: Building | null = null, bs = 0;
    for (const b of all) {
      const hay = `${b.name} ${b.address}`.toLowerCase();
      const s = words.filter((w) => hay.includes(w)).length / words.length + (hay.includes(p) ? 1 : 0);
      if (s > bs) { bs = s; best = b; }
    }
    if (best && bs >= 0.67 && !out.includes(best)) out.push(best);
  }
  return out;
}

function scope(all: Building[], t: string, areas: string[]) {
  let rows = all.filter((b) => b.eui != null);
  const notes: string[] = [];
  const zip = t.match(/\b(606\d{2})\b/);
  if (zip) { rows = rows.filter((b) => b.zip === zip[1]); notes.push(`ZIP ${zip[1]}`); }
  const area = areas.find((a) => a && t.includes(a.toLowerCase()));
  if (area) { rows = rows.filter((b) => b.area === area); notes.push(area); }
  const tw = TYPE_WORDS.find(([re]) => re.test(t));
  if (tw) { rows = rows.filter((b) => b.type.toLowerCase().includes(tw[1].toLowerCase().split(' ')[0].toLowerCase())); notes.push(tw[1]); }
  const big = t.match(/over\s+([\d,.]+)\s*(k|m)?\s*(sq|square)/);
  if (big) { const n = parseFloat(big[1].replace(/,/g, '')) * (big[2] === 'k' ? 1e3 : big[2] === 'm' ? 1e6 : 1); rows = rows.filter((b) => b.sqft > n); notes.push(`over ${fmt.int(n)} sq ft`); }
  return { rows, where: notes.length ? notes.join(', ') : 'all cities' };
}

const C = {
  name: ['Building', (b: Building) => <Link to={`/building/${b.id}`} className="font-medium hover:underline">{b.name}<span className="block text-xs text-primary/45 font-normal">{b.address} · {b.type}</span></Link>] as Col,
  score: ['Score', (b: Building) => <ScorePill score={b.score} small />] as Col,
  eui: ['EUI / median', (b: Building) => `${fmt.one(b.eui)} / ${fmt.one(b.peerMedian)}`] as Col,
  spend: ['Spend (modeled)', (b: Building) => fmt.money(b.annualCost)] as Col,
  trend: ['Trend / yr', (b: Building) => fmt.pct(b.trendPct)] as Col,
  conf: ['Confidence', (b: Building) => <ConfDot c={b.confidence} />] as Col,
  comp: ['Completeness', (b: Building) => `${b.completenessPct}%`] as Col,
  missing: ['Missing', (b: Building) => b.completeness.filter((c) => !c.ok && !c.field.startsWith('Utility')).map((c) => c.field).join(', ') || 'Only private bills'] as Col,
};

async function answer(q: string, all: Building[], areas: string[], signedIn: boolean): Promise<Answer> {
  const t = q.toLowerCase();
  if (/compare|versus| vs\.? /.test(t)) {
    const rows = findBuildings(all, q).slice(0, 4);
    if (rows.length >= 2) return { q, text: `Here are ${rows.length} buildings side by side. Lowest EUI: ${[...rows].sort((a, b) => (a.eui || 1e9) - (b.eui || 1e9))[0].name}. Highest opportunity score: ${[...rows].sort((a, b) => b.score - a.score)[0].name}.`, rows, cols: [C.name, C.score, C.eui, C.spend, C.trend, C.conf], how: 'Matched building names and addresses in the City dataset.', link: [`/compare?ids=${rows.map((b) => b.id).join(',')}`, 'Open full comparison'] };
    return { q, text: 'I could not match at least two buildings. Use names or addresses as they appear in the explorer, separated by "and", or six-digit City IDs.', rows, cols: [C.name], how: 'Name and address matching.' };
  }
  if (/explain|why does|why is/.test(t)) {
    const [b] = findBuildings(all, q);
    if (!b) return { q, text: 'Which building? Give its name, address or six-digit City ID.', rows: [], cols: [], how: '' };
    return { q, text: `${b.name} scores ${b.score} of 100 (${b.confidence.toLowerCase()} confidence). ` + b.signals.map((s) => `${s.label}: ${s.points}/${s.max}. ${s.evidence}`).join(' '), rows: [b], cols: [C.name, C.score, C.eui, C.conf], how: 'Civic scoring v1: five public signals.', link: [`/building/${b.id}?tab=opportunities`, 'Open the opportunity tab'] };
  }
  if (/financ|payback|npv|roi|scenario/.test(t)) {
    const [b] = findBuildings(all, q);
    if (!b) return { q, text: 'Which building? Give its name, address or six-digit City ID.', rows: [], cols: [], how: '' };
    const r = scenario(b, { ...ratesFor(b.city), savingsPct: suggestedSavingsPct(b), costPerSqFt: suggestedCost(b) });
    return { q, text: b.annualCost ? `Modeled at typical rates, ${b.name} spends about ${fmt.money(r.cost)} a year. Saving ${suggestedSavingsPct(b)}% (closing the gap to the peer median) is about ${fmt.money(r.savings)} a year. At $${suggestedCost(b).toFixed(2)}/sq ft and ${ratesFor(b.city).incentivePct}% incentives, the net cost is ${fmt.money(r.net)}, a ${fmt.one(r.payback)}-year payback and a ${ratesFor(b.city).years}-year NPV of ${fmt.money(r.npv)}. These are assumptions, not quotes.` : `${b.name} has no reported fuel use, so there is nothing to model.`, rows: [b], cols: [C.name, C.spend, C.score], how: 'Civic financial model with default assumptions. Edit them in the Financials tab.', link: [`/building/${b.id}?tab=financials`, 'Change the assumptions'] };
  }
  if (/declin|worse|worsen|rising|increas|getting worse/.test(t)) {
    const s = scope(all, t, areas);
    const rows = s.rows.filter((b) => b.trendPct != null && b.trendPct > 3).sort((a, b) => b.trendPct! - a.trendPct!);
    return { q, text: `${rows.length} buildings in ${s.where} have weather-normalized energy use rising more than 3% a year over their last reported years. Top 10 below. Some rises reflect occupancy returning after 2020 and 2021, so check each one.`, rows: rows.slice(0, 10), cols: [C.name, C.trend, C.eui, C.score], how: 'Least-squares trend over each building\'s last five reported years.' };
  }
  if (/missing|incomplete|complete|gaps? in|data quality/.test(t)) {
    const s = scope(all.filter(() => true), t, areas);
    const rows = [...s.rows].sort((a, b) => a.completenessPct - b.completenessPct);
    const avg = Math.round(s.rows.reduce((x, b) => x + b.completenessPct, 0) / Math.max(1, s.rows.length));
    return { q, text: `Across ${s.rows.length.toLocaleString()} buildings in ${s.where}, average data completeness is ${avg}%. The least complete are below. Utility bills are private for every building, so they are not counted against anyone.`, rows: rows.slice(0, 10), cols: [C.name, C.comp, C.missing], how: 'Nine fields checked per building. See the Sources tab.' };
  }
  if (/portfolio/.test(t)) {
    if (!signedIn) return { q, text: 'Portfolio assessments use your saved portfolios. Create a free account, save buildings to a portfolio, then ask again.', rows: [], cols: [], how: '', link: ['/signup', 'Create free account'] };
    const ports = await listRecords('portfolios');
    if (!ports.length) return { q, text: 'You have no portfolios yet. Select buildings in the explorer and save them to one.', rows: [], cols: [], how: '', link: ['/explorer', 'Open the explorer'] };
    const p = ports.find((x) => t.includes(String(x.name).toLowerCase())) || ports[0];
    const rows = ((p.buildingIds || []) as string[]).map((i) => all.find((b) => b.id === i)).filter(Boolean).sort((a: any, b: any) => b.score - a.score) as Building[];
    const cost = rows.reduce((s, b) => s + (b.annualCost || 0), 0);
    return { q, text: `${p.name}: ${rows.length} buildings, about ${fmt.money(cost)} a year in energy (modeled). ${rows.filter((b) => b.score >= 60).length} score 60 or more. Start with ${rows[0]?.name || 'the top building'}.`, rows, cols: [C.name, C.score, C.eui, C.spend, C.conf], how: 'Your saved portfolio, scored on City data.', link: [`/report/portfolio/${p.id}`, 'Open the portfolio report'] };
  }
  const s = scope(all, t, areas);
  const rows = [...s.rows].sort((a, b) => b.score - a.score);
  const hi = rows.filter((b) => b.score >= 60).length;
  return { q, text: `Of ${s.rows.length.toLocaleString()} buildings with energy data in ${s.where}, ${hi} score 60 or more. The ten strongest opportunities are below. A high score means worth investigating, not a guaranteed retrofit.`, rows: rows.slice(0, 10), cols: [C.name, C.score, C.eui, C.spend, C.conf], how: 'Ranked by Civic opportunity score.', link: [`/explorer?min=60${s.where !== 'all cities' ? `&q=${encodeURIComponent(s.where.split(', ')[0])}` : ''}`, 'See all in the explorer'] };
}

let sampler: any;
async function getSampler() {
  if (sampler !== undefined) return sampler;
  const w = window as any;
  if (typeof w.claude?.use !== 'function') return (sampler = null);
  try { sampler = await w.claude.use('sample'); } catch { sampler = null; }
  return sampler;
}

async function summarize(a: Answer): Promise<string | null> {
  const s = await getSampler();
  if (!s || !a.rows.length) return null;
  const recs = a.rows.slice(0, 10).map((b) => ({ name: b.name, address: b.address, type: b.type, sqft: Math.round(b.sqft), site_eui: b.eui && +b.eui.toFixed(1), peer_median_eui: b.peerMedian && +b.peerMedian.toFixed(1), peer_percentile: b.percentile, trend_pct_per_year: b.trendPct && +b.trendPct.toFixed(1), energy_star: b.star, opportunity_score: b.score, confidence: b.confidence, modeled_annual_cost_usd: b.annualCost && Math.round(b.annualCost), data_completeness_pct: b.completenessPct }));
  const prompt = `You are Civic Energy's building intelligence assistant. Answer the user's question in 2 to 4 plain sentences using ONLY the records below, which come from city energy benchmarking data (Chicago, New York, Boston, Seattle, Denver and Washington DC)set and Civic's model. Name buildings and quote numbers exactly as given. Do not add any number, fact or building that is not in the records. Say what is uncertain (costs are modeled at typical rates; a high score means worth investigating, not proof). Do not use em dashes.\n\nQuestion: ${a.q}\n\nRecords:\n${JSON.stringify(recs)}\n\nReturn JSON: {"summary": "..."}`;
  try { const r = await s.json(prompt, { modelTier: 'default' }); const t = String(r?.summary || '').replace(/—/g, ', ').trim(); return t || null; } catch { return null; }
}

const EXAMPLES = ['Which New York buildings have the strongest opportunities?', 'Top office opportunities in the Loop', 'Which hospitals have declining performance?', 'Explain the score for 233 S Wacker', 'Identify missing information in Near North Side', 'Payback for Merchandise Mart', 'Generate a portfolio assessment'];

export function AssistantPage() {
  const session = useSession();
  const [all, setAll] = useState<Building[]>([]);
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Answer[]>([]);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { loadBuildings().then(setAll); }, []);
  const areas = Array.from(new Set(all.map((b) => b.area))).sort((a, b) => b.length - a.length);
  const ask = async (text: string) => {
    if (!text.trim() || !all.length) return;
    setBusy(true); setQ('');
    const a = await answer(text.trim(), all, areas, !!session);
    setItems((x) => [...x, { ...a, summary: undefined }]);
    setTimeout(() => end.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    const sum = await summarize(a);
    setItems((x) => x.map((it) => it === x[x.length - 1] && it.q === a.q ? { ...it, summary: sum } : it));
    setBusy(false);
  };
  return (
    <AppPage>
      <AppHeader eyebrow="Civic assistant · Beta" title="Ask the building data." lead="Every answer is a query over the City's records for 3,852 buildings. The records are shown with each answer, and any written summary may only use them." />
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8">
        {items.length === 0 && (
          <div className="flex flex-wrap gap-2">{EXAMPLES.map((e) => <button key={e} onClick={() => ask(e)} disabled={!all.length} className="rounded-full border border-primary/15 bg-white px-4 h-9 text-sm hover:bg-primary/5">{e}</button>)}</div>
        )}
        <div className="space-y-8 mt-2">
          {items.map((a, k) => (
            <div key={k}>
              <p className="ml-auto w-fit max-w-[80%] rounded-2xl px-4 py-2.5 text-sm text-white" style={{ background: INK }}>{a.q}</p>
              <Panel className="mt-3">
                {a.summary && <div className="mb-4 pb-4 border-b border-dashed border-primary/15"><p className="flex items-center gap-2 font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50"><Sparkles className="w-3.5 h-3.5" />Summary written by Claude from the records below</p><p className="text-[15px] leading-relaxed mt-2">{a.summary}</p></div>}
                {a.summary === undefined && a.rows.length > 0 && <p className="text-xs text-primary/40 mb-3">Writing a summary…</p>}
                <p className="text-[15px] leading-relaxed">{a.text}</p>
                {a.rows.length > 0 && a.cols.length > 0 && (
                  <div className="overflow-x-auto mt-4"><table className="w-full text-sm min-w-[560px]"><thead className="text-left text-primary/50 font-geist-mono text-[10px] uppercase tracking-[0.14em]"><tr className="border-b border-primary/10">{a.cols.map(([h]) => <th key={h} className="p-2 font-normal">{h}</th>)}</tr></thead><tbody>{a.rows.map((b) => <tr key={b.id} className="border-b border-primary/5 tabular-nums">{a.cols.map(([h, f]) => <td key={h} className="p-2 align-top">{f(b)}</td>)}</tr>)}</tbody></table></div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
                  <p className="text-xs text-primary/45">{a.how && <>Method: {a.how} </>}<Tag tone="public">City data</Tag></p>
                  {a.link && <Link to={a.link[0]} className="text-sm underline">{a.link[1]}</Link>}
                </div>
              </Panel>
            </div>
          ))}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="sticky bottom-4 mt-8 flex gap-2 bg-[#F6F5EC] rounded-full border border-primary/15 p-1.5 shadow-[0_10px_30px_rgba(8,46,41,0.1)]">
          <input aria-label="Ask a question" value={q} onChange={(e) => setQ(e.target.value)} placeholder={all.length ? 'Ask about buildings, scores, trends, gaps or your portfolio' : 'Loading the City data…'} className="flex-1 bg-transparent px-4 text-sm focus:outline-none" />
          <button type="submit" disabled={busy || !all.length} className="h-10 px-5 rounded-full text-white text-sm flex items-center gap-2 disabled:opacity-50" style={{ background: INK }}><Send className="w-4 h-4" />Ask</button>
        </form>
      </div>
    </AppPage>
  );
}

export default AssistantPage;
