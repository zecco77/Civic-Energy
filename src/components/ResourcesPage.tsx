import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { BrandPage, PageHero, Section, Grid, Cell, ClosingCTA, Eyebrow, INK, ACCENT } from './brand';
import { loadBuildings, Building, fmt, DATASET } from '../lib/intel';

export function ResourcesHub() {
  const items: [string, string, string, string, string][] = [
    ['Chicago Building Intelligence Report', '/resources/chicago-report', 'Every benchmarked building, summed up: by type, by neighborhood and over ten years. Computed live from City data.', 'BarChart3', 'Report'],
    ['Why Civic, if the data is public?', '/why-civic', 'What free public tools do, where Civic fits, and what is live today.', 'Scale', 'Why Civic'],
    ['Opportunity scoring method', '/methodology#scoring', 'The five signals, their points and how confidence is set.', 'Gauge', 'Method'],
    ['Data sources and licenses', '/data-sources', 'Every source, how we access it, how often it updates and what is live.', 'Database', 'Sources'],
    ['Chicago benchmarking checklist', '/tools/benchmarking-checklist', 'The City\'s yearly steps in order, with official links.', 'ClipboardCheck', 'Checklist'],
    ['Retrofit ROI calculator', '/tools/roi', 'Payback, NPV and ROI with your own numbers.', 'Calculator', 'ROI'],
    ['Sample portfolio report', '/portfolios', 'Save a few buildings and print a cited portfolio report.', 'FileText', 'Sample'],
    ['Cities and laws', '/cities', 'Seven building performance laws: limits, fines, deadlines and sources.', 'Landmark', 'Cities'],
    ['Blog', '/blog', 'Notes on building laws, data and energy programs.', 'BookOpen', 'Blog'],
  ];
  return (
    <BrandPage>
      <PageHero art="blog" eyebrow="Resources" title={<>Research and tools, not brochures.</>} lead="City laws and deadlines, data reports, our methods in full, and free tools. Nothing here is behind an email form." />
      <Section>
        <Grid cols={4}>{items.map(([t, to, d, st, lb], k) => <Cell key={t} stamp={st} label={lb} tone={k % 2 ? 'green' : 'orange'} className="min-h-[300px] flex flex-col"><p className="font-geist text-xl">{t}</p><p className="text-sm text-primary/65 mt-3 flex-1">{d}</p><Link to={to} className="mt-4 text-sm underline">Open</Link></Cell>)}</Grid>
      </Section>
      <ClosingCTA />
    </BrandPage>
  );
}

const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export function ChicagoReport() {
  const [all, setAll] = useState<Building[] | null>(null);
  useEffect(() => { loadBuildings().then((b) => setAll(b.filter((x) => x.city === 'chicago'))); }, []);
  const r = useMemo(() => {
    if (!all) return null;
    const e = all.filter((b) => b.eui != null);
    const byType = new Map<string, Building[]>();
    e.forEach((b) => (byType.get(b.type) || byType.set(b.type, []).get(b.type)!).push(b));
    const types = Array.from(byType.entries()).sort((a, b) => b[1].length - a[1].length).slice(0, 10).map(([t, bs]) => ({ t, n: bs.length, med: median(bs.map((b) => b.eui!)), hi: bs.filter((b) => b.score >= 60).length, spend: bs.reduce((s, b) => s + (b.annualCost || 0), 0) }));
    const byArea = new Map<string, Building[]>();
    e.forEach((b) => b.area && (byArea.get(b.area) || byArea.set(b.area, []).get(b.area)!).push(b));
    const areas = Array.from(byArea.entries()).map(([a, bs]) => ({ a, n: bs.length, spend: bs.reduce((s, b) => s + (b.annualCost || 0), 0), hi: bs.filter((b) => b.score >= 60).length })).sort((x, y) => y.spend - x.spend).slice(0, 10);
    const years: { year: number; median: number | null; n: number }[] = [];
    for (let y = 2016; y <= 2023; y++) { const v = all.map((b) => b.history.find((h) => h.year === y)).filter((h) => h && (h.wnEui || h.eui)).map((h) => (h!.wnEui || h!.eui)!); years.push({ year: y, median: v.length ? +median(v)!.toFixed(1) : null, n: v.length }); }
    const latestYear = Math.max(...all.map((b) => +(String(b.status).slice(0, 4)) || 0));
    const inLatest = all.filter((b) => b.status.startsWith(String(latestYear)));
    const submitted = inLatest.filter((b) => /submitted/i.test(b.status)).length;
    return {
      n: all.length, nE: e.length, sqft: e.reduce((s, b) => s + b.sqft, 0), spend: e.reduce((s, b) => s + (b.annualCost || 0), 0), ghg: e.reduce((s, b) => s + (b.ghg || 0), 0),
      hi: e.filter((b) => b.score >= 60).length, rising: e.filter((b) => b.trendPct != null && b.trendPct > 3).length, types, areas, years, latestYear, inLatest: inLatest.length, submitted,
      top10share: (() => { const s = [...e].sort((a, b) => (b.annualCost || 0) - (a.annualCost || 0)); const tot = s.reduce((x, b) => x + (b.annualCost || 0), 0); return tot ? s.slice(0, Math.round(s.length * 0.1)).reduce((x, b) => x + (b.annualCost || 0), 0) / tot : 0; })(),
    };
  }, [all]);

  return (
    <BrandPage>
      <PageHero art="data" eyebrow="Chicago Building Intelligence Report" title={<>Chicago's large buildings, in numbers.</>} lead="Every building in the City of Chicago's energy benchmarking data, summed up by type, neighborhood and year. Computed in your browser from the City's records each time you open this page." />
      {!r ? <Section><p className="text-primary/60">Loading the City data…</p></Section> : (<>
        <Section eyebrow="Headline numbers" title="What the City data shows">
          <Grid cols={4}>
            {[[fmt.int(r.nE), `buildings with energy data, of ${fmt.int(r.n)} on record`], [`${(r.sqft / 1e6).toFixed(0)}M sq ft`, 'of floor area'], [fmt.money(r.spend), 'a year in energy, modeled at typical rates'], [`${(r.ghg / 1e6).toFixed(2)}M tCO2e`, 'reported emissions, latest year per building']].map(([v, l]) => <Cell key={l} className="min-h-[160px]"><p className="font-geist text-4xl tracking-tight">{v}</p><p className="text-sm text-primary/60 mt-3">{l}</p></Cell>)}
          </Grid>
          <ul className="mt-10 space-y-3 max-w-3xl text-[15px]">
            <li>The top 10% of buildings by spend account for about <b>{Math.round(r.top10share * 100)}%</b> of modeled energy spend. A short list covers most of the money.</li>
            <li><b>{fmt.int(r.hi)}</b> buildings score 60 or more for opportunity, and <b>{fmt.int(r.rising)}</b> show weather-normalized energy use rising more than 3% a year.</li>
            <li>Of {fmt.int(r.inLatest)} buildings whose latest City record is for {r.latestYear}, <b>{fmt.int(r.submitted)}</b> are marked Submitted.</li>
          </ul>
        </Section>

        <Section eyebrow="Ten years" title="Median energy use per sq ft, by year" lead="Weather-normalized site EUI, kBtu per sq ft, across every building that reported that year. 2020 and 2021 reflect lower occupancy in many buildings.">
          <div className="h-72"><ResponsiveContainer><BarChart data={r.years}><CartesianGrid stroke="rgba(8,46,41,.06)" vertical={false} /><XAxis dataKey="year" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} width={40} /><Tooltip /><Bar dataKey="median" name="Median EUI" fill={INK} radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </Section>

        <Section eyebrow="By type" title="The ten most common building types">
          <div className="overflow-x-auto"><table className="w-full text-left text-sm border-t border-primary/15 min-w-[680px]">
            <thead><tr className="text-primary/50"><th className="py-3 pr-4 font-normal">Type</th><th className="py-3 pr-4 font-normal text-right">Buildings</th><th className="py-3 pr-4 font-normal text-right">Median EUI</th><th className="py-3 pr-4 font-normal text-right">Score 60+</th><th className="py-3 font-normal text-right">Spend / yr (modeled)</th></tr></thead>
            <tbody className="divide-y divide-primary/10 border-y border-primary/15 tabular-nums">{r.types.map((t) => <tr key={t.t}><td className="py-3 pr-4"><Link to={`/explorer?type=${encodeURIComponent(t.t)}`} className="hover:underline">{t.t}</Link></td><td className="py-3 pr-4 text-right">{t.n}</td><td className="py-3 pr-4 text-right">{fmt.one(t.med)}</td><td className="py-3 pr-4 text-right" style={{ color: ACCENT }}>{t.hi}</td><td className="py-3 text-right">{fmt.money(t.spend)}</td></tr>)}</tbody>
          </table></div>
        </Section>

        <Section eyebrow="By neighborhood" title="Where the energy money is">
          <div className="overflow-x-auto"><table className="w-full text-left text-sm border-t border-primary/15 min-w-[600px]">
            <thead><tr className="text-primary/50"><th className="py-3 pr-4 font-normal">Community area</th><th className="py-3 pr-4 font-normal text-right">Buildings</th><th className="py-3 pr-4 font-normal text-right">Score 60+</th><th className="py-3 font-normal text-right">Spend / yr (modeled)</th></tr></thead>
            <tbody className="divide-y divide-primary/10 border-y border-primary/15 tabular-nums">{r.areas.map((a) => <tr key={a.a}><td className="py-3 pr-4"><Link to={`/explorer?area=${encodeURIComponent(a.a)}`} className="hover:underline">{a.a}</Link></td><td className="py-3 pr-4 text-right">{a.n}</td><td className="py-3 pr-4 text-right" style={{ color: ACCENT }}>{a.hi}</td><td className="py-3 text-right">{fmt.money(a.spend)}</td></tr>)}</tbody>
          </table></div>
          <p className="text-xs text-primary/50 mt-6">Source: {DATASET.publisher}, <a href={DATASET.url} className="underline" target="_blank" rel="noopener noreferrer">{DATASET.name}</a>, latest reported year per building. Spend is modeled at typical ComEd and Peoples Gas rates. Scores follow the <Link to="/methodology#scoring" className="underline">Civic method</Link>. The data covers buildings over 50,000 sq ft that report, not every building in Chicago.</p>
        </Section>
      </>)}
      <ClosingCTA title="Find the buildings behind the numbers" lead="Open any type or neighborhood in the explorer." />
    </BrandPage>
  );
}
