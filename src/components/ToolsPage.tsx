import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandPage, PageHero, Section, Grid, Cell, ClosingCTA, Eyebrow, Btn, INK, ACCENT } from './brand';
import { inputCls, Tag } from './intel/ui';
import { fmt } from '../lib/intel';

export function ToolsHub() {
  const tools: [string, string, string, string, string][] = [
    ['Fine checker', '/check', 'What a building owes under any of seven city laws, this period and next.', 'Gauge', 'Fine checker'],
    ['Building explorer', '/explorer', 'Filter, map and export 54,000 benchmarked buildings in six cities with opportunity scores.', 'Search', 'Explorer'],
    ['Building opportunity snapshot', '/search', 'Any building\'s spend, waste and peer position in seconds.', 'Gauge', 'Snapshot'],
    ['Building comparison', '/compare', 'Up to four buildings side by side, with history.', 'Scale', 'Compare'],
    ['Retrofit ROI calculator', '/tools/roi', 'Payback, NPV and ROI for any project, with your own numbers.', 'Calculator', 'ROI'],
    ['Chicago benchmarking checklist', '/tools/benchmarking-checklist', 'The City of Chicago\'s yearly steps, in order, with official links.', 'ClipboardCheck', 'Checklist'],
    ['Data completeness check', '/explorer', 'Every building profile lists which key data is present or missing.', 'Database', 'Data'],
    ['Civic assistant', '/assistant', 'Ask questions of the building data. Answers show their records.', 'MessageSquare', 'Assistant'],
    ['Sample portfolio report', '/portfolios', 'Save a few buildings to a portfolio and print the report.', 'FileText', 'Report'],
  ];
  return (
    <BrandPage>
      <PageHero art="careers" eyebrow="Free tools" title={<>Useful on day one. No sales call.</>} lead="Free tools built on six cities' public building data and seven building performance laws. Most work without an account. Saving portfolios, searches and the pipeline needs a free account." />
      <Section>
        <Grid cols={4}>{tools.map(([t, to, d, st, lb], k) => <Cell key={t} stamp={st} label={lb} tone={k % 2 ? 'green' : 'orange'} className="min-h-[300px] flex flex-col"><p className="font-geist text-xl">{t}</p><p className="text-sm text-primary/65 mt-3 flex-1">{d}</p><Link to={to} className="mt-4 text-sm underline">Open</Link></Cell>)}</Grid>
      </Section>
      <ClosingCTA />
    </BrandPage>
  );
}

export function RoiCalculator() {
  const [v, setV] = useState({ spend: 400000, savingsPct: 15, cost: 900000, incentives: 15, discount: 7, years: 15, escalation: 2 });
  const savings = v.spend * v.savingsPct / 100;
  const net = v.cost * (1 - v.incentives / 100);
  let npv = -net, cum = -net, payYear: number | null = null;
  const rows = [];
  for (let y = 1; y <= v.years; y++) {
    const s = savings * Math.pow(1 + v.escalation / 100, y - 1);
    npv += s / Math.pow(1 + v.discount / 100, y);
    const before = cum; cum += s;
    if (payYear == null && cum >= 0) payYear = y - 1 + (-before / s);
    rows.push({ y, s, cum });
  }
  const total = rows.reduce((a, r) => a + r.s, 0);
  const max = Math.max(...rows.map((r) => Math.abs(r.cum)), net);
  const F = (k: keyof typeof v, label: string, step = 1, suffix = '') => (
    <label className="block"><span className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50">{label}</span>
      <div className="flex items-center gap-2 mt-1"><input type="number" step={step} value={v[k]} onChange={(e) => setV({ ...v, [k]: parseFloat(e.target.value) || 0 })} className={`${inputCls} w-full`} /><span className="text-xs text-primary/50 w-8">{suffix}</span></div></label>
  );
  return (
    <BrandPage>
      <PageHero art="pricing" eyebrow="Free tool · Retrofit ROI calculator" title="Will the project pay back?" lead="Enter the building's energy spend, the savings you expect and the project cost. Uses your numbers only. For a benchmarked Chicago building, the Financials tab in its profile fills these in from City data." />
      <Section>
        <div className="grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-10">
          <div className="grid grid-cols-2 gap-4 content-start">
            {F('spend', 'Annual energy spend $', 1000)}{F('savingsPct', 'Expected savings', 1, '%')}
            {F('cost', 'Project cost $', 1000)}{F('incentives', 'Incentives', 1, '%')}
            {F('discount', 'Discount rate', 0.5, '%')}{F('escalation', 'Energy price rise / yr', 0.5, '%')}
            {F('years', 'Horizon', 1, 'yrs')}
          </div>
          <div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 border-y border-dashed border-primary/20 py-6">
              {[['Savings, year 1', fmt.money(savings)], ['Net cost', fmt.money(net)], ['Payback', payYear != null ? `${payYear.toFixed(1)} yrs` : `> ${v.years} yrs`], [`NPV, ${v.years} yrs`, fmt.money(npv)]].map(([l, x], k) => <div key={l}><Eyebrow>{l}</Eyebrow><p className="font-geist text-3xl mt-2" style={{ color: k === 2 ? ACCENT : INK }}>{x}</p></div>)}
            </div>
            <p className="text-sm text-primary/60 mt-4">Lifetime savings {fmt.money(total)} · ROI {net > 0 ? Math.round(((total - net) / net) * 100) : 0}% <Tag tone="modeled">your inputs</Tag></p>
            <div className="mt-6 flex items-end gap-1 h-48" aria-label="Cumulative cash position by year">
              {rows.map((r) => <div key={r.y} className="flex-1 flex flex-col justify-end items-center h-full" title={`Year ${r.y}: ${fmt.money(r.cum)}`}><div className="w-full rounded-t" style={{ height: `${Math.max(2, (Math.abs(r.cum) / max) * 100)}%`, background: r.cum >= 0 ? '#4F8A5B' : 'rgba(8,46,41,.25)' }} /><span className="text-[9px] text-primary/40 mt-1">{r.y}</span></div>)}
            </div>
            <p className="text-xs text-primary/50 mt-3">Bars show cumulative cash position by year: grey while the project is still paying back, green after. Not a quote or a guarantee of savings.</p>
          </div>
        </div>
      </Section>
      <ClosingCTA title="Run it on a real building" lead="Every benchmarked building in six cities has a financial scenario built from its reported energy use." />
    </BrandPage>
  );
}

const STEPS: [string, string, string[]][] = [
  ['Confirm the building must comply', 'Commercial, institutional and residential buildings of 50,000 sq ft or more in Chicago must benchmark. Check the City\'s Covered Buildings List, which also lists the next year data verification is due.', ['Find the building on the Covered Buildings List', 'Name a benchmarking lead (staff member or third party)']],
  ['Collect a full year of data', 'Whole-building energy use for the previous calendar year: electricity, gas, district steam or chilled water, plus floor area and use details.', ['Request whole-building data from ComEd and Peoples Gas', 'Confirm gross floor area and primary use']],
  ['Enter it in ENERGY STAR Portfolio Manager', 'The free EPA tool the City uses for reporting. Check that the property and meter data are complete.', ['Create or update the property', 'Enter or connect all meters for the full year']],
  ['Verify the data, every third year', 'In the first year a building benchmarks and every third year after, the data must be reviewed by an in-house or third-party licensed professional.', ['Check whether this is a verification year', 'Generate the Data Verification Checklist in Portfolio Manager']],
  ['Submit to the City by June 1', 'Share the report with the City through Portfolio Manager. The annual deadline is June 1.', ['Submit the report through Portfolio Manager', 'Keep records of the submission']],
  ['Post the Chicago Energy Rating', 'The City issues each building a 0 to 4 star placard from its reported data, to be printed and displayed.', ['Download the placard with the 6-digit Chicago Energy Benchmarking ID', 'Print it in color on 11 x 17 paper and post it']],
];

export function BenchmarkingChecklist() {
  const [done, setDone] = useState<Record<string, boolean>>(() => { try { return JSON.parse(localStorage.getItem('civic:checklist') || '{}'); } catch { return {}; } });
  const toggle = (k: string) => { const n = { ...done, [k]: !done[k] }; setDone(n); try { localStorage.setItem('civic:checklist', JSON.stringify(n)); } catch { /* */ } };
  const total = STEPS.reduce((s, x) => s + x[2].length, 0), n = Object.values(done).filter(Boolean).length;
  return (
    <BrandPage>
      <PageHero art="agreement" eyebrow="Free tool · Chicago benchmarking checklist" title="Benchmark on time, every year." lead="The City of Chicago's yearly benchmarking steps in order, from the City's own guidance. Tick items as you go: progress stays in this browser." />
      <Section>
        <p className="font-geist-mono text-xs uppercase tracking-[0.16em] text-primary/55">{n} of {total} done</p>
        <div className="h-1.5 rounded-full bg-primary/10 mt-2 mb-10 overflow-hidden"><div className="h-full" style={{ width: `${(n / total) * 100}%`, background: ACCENT }} /></div>
        <ol className="space-y-8">
          {STEPS.map(([t, d, items], k) => (
            <li key={t} className="grid md:grid-cols-[80px_1fr] gap-4 border-t border-dashed border-primary/20 pt-6">
              <span className="font-geist text-4xl text-primary/25">0{k + 1}</span>
              <div><p className="font-geist text-2xl">{t}</p><p className="text-primary/65 mt-2 max-w-2xl">{d}</p>
                <ul className="mt-4 space-y-2">{items.map((it) => <li key={it}><label className="flex items-center gap-3 text-sm cursor-pointer"><input type="checkbox" checked={!!done[it]} onChange={() => toggle(it)} className="accent-[#082E29] w-4 h-4" /><span className={done[it] ? 'line-through text-primary/40' : ''}>{it}</span></label></li>)}</ul>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-12 text-sm text-primary/60 space-y-1">
          <p>Official sources: <a className="underline" href="https://www.chicago.gov/city/en/depts/mayor/supp_info/chicago-energy-benchmarking/Chicago_Energy_Benchmarking_Guidance_Matls.html" target="_blank" rel="noopener noreferrer">City of Chicago benchmarking guidance</a> · <a className="underline" href="https://chicago.gov/city/en/progs/env/ChicagoEnergyRating.html" target="_blank" rel="noopener noreferrer">Chicago Energy Rating</a> · <a className="underline" href="https://www.energystar.gov/buildings/benchmark" target="_blank" rel="noopener noreferrer">ENERGY STAR Portfolio Manager</a></p>
          <p className="text-xs text-primary/45">A summary, not legal advice. The City's rules and its Help Desk are the final word.</p>
        </div>
        <div className="mt-8 flex flex-wrap gap-3"><Btn to="/explorer">Check a building's reporting status</Btn><Btn to="/contact" variant="ghost">Get help benchmarking</Btn></div>
      </Section>
      <ClosingCTA />
    </BrandPage>
  );
}
