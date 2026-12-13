import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandPage, PageHero, Section, Grid, Cell, ClosingCTA, Eyebrow, Btn, INK, ACCENT } from './brand';
import { Stamp } from '../icons';
import { loadBuildings, Building, SYSTEMS, MEASURES, fmt, SOURCES } from '../lib/intel';
import { Tag, ScorePill } from './intel/ui';

/* Every fix, grouped by building system, and the Chicago buildings that show signs of needing it.
   Savings figures are cited where a public source gives one, and labeled as Civic assumptions otherwise. */

const ABOUT: Record<string, { what: string; fixes: string[] }> = {
  controls: { what: 'Schedules, setpoints and sequences drift. Retro-commissioning finds and fixes that drift, usually with no new equipment.', fixes: ['Retro-commissioning', 'Schedule and setpoint resets', 'Building automation tune-up'] },
  lighting: { what: 'Lighting is one of the largest electric uses in commercial buildings, and one of the fastest paybacks.', fixes: ['LED lighting and controls', 'Occupancy and daylight sensors', 'After-hours plug load controls'] },
  hvac: { what: 'Fans and pumps often run at full speed whatever the load. Variable-speed drives and controls match them to demand.', fixes: ['Fan and pump drives (VFDs)', 'Demand-controlled ventilation', 'Chiller and cooling tower optimization'] },
  heating: { what: 'Old boilers and steam systems lose heat before it reaches the space. Chicago winters make this the largest cost for many buildings.', fixes: ['Heating plant and hot water', 'Steam trap and pipe insulation repair', 'Heat pump assessment'] },
  envelope: { what: 'Air leaks and thin insulation make every heating fix work harder. Usually done with roof or window work already planned.', fixes: ['Envelope, windows and air sealing', 'Roof insulation at re-roofing', 'Thermal imaging to find leaks'] },
  monitoring: { what: 'Without monthly data, nobody can see drift or prove savings. Monitoring keeps every other fix honest.', fixes: ['Utility data connection', 'Monthly tracking against a baseline', 'Measurement and verification'] },
};

export function UpgradesPage() {
  const [all, setAll] = useState<Building[] | null>(null);
  const [k, setK] = useState(0);
  useEffect(() => { loadBuildings().then(setAll); }, []);
  const counts = useMemo(() => SYSTEMS.map((s) => { const m = (all || []).filter((b) => b.eui != null && s.test(b)); return { n: m.length, spend: m.reduce((t, b) => t + (b.annualCost || 0), 0), top: [...m].sort((a, b) => b.score - a.score).slice(0, 4) }; }), [all]);
  const s = SYSTEMS[k], c = counts[k], a = ABOUT[s.key];
  const ms = MEASURES.filter((m) => m.system === s.key);

  return (
    <BrandPage>
      <PageHero art="contractors" eyebrow="Upgrades" title={<>Every fix, and the buildings that need it.</>} lead="Six building systems, from quick tune-ups to capital projects. For each one: what it is, what it can save with the source, and the Chicago buildings whose City data shows the signs." />

      <section className="py-16 md:py-20 border-b border-dashed border-primary/20">
        <div className="max-w-6xl mx-auto px-6">
          <div role="tablist" className="grid grid-cols-3 md:grid-cols-6 border-t border-l border-primary/15">
            {SYSTEMS.map((x, i) => (
              <button key={x.key} role="tab" aria-selected={i === k} onClick={() => setK(i)} className={`border-r border-b border-primary/15 p-4 text-left transition-colors ${i === k ? 'text-white' : 'hover:bg-primary/[0.03]'}`} style={i === k ? { background: INK } : {}}>
                <span className={`font-geist-mono text-[11px] ${i === k ? 'text-white/60' : 'text-primary/40'}`}>{x.n}</span>
                <span className="block font-geist text-[15px] leading-snug mt-1">{x.name}</span>
                <span className={`block text-xs mt-2 tabular-nums ${i === k ? 'text-white/60' : 'text-primary/50'}`}>{all ? `${counts[i].n} buildings` : '…'}</span>
              </button>
            ))}
          </div>

          <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-10 mt-12">
            <div>
              <div className="flex items-center gap-5"><Stamp name={s.stamp} label={s.n} tone={k % 2 ? 'green' : 'orange'} width={104} /><div><Eyebrow>System {s.n}</Eyebrow><h2 className="font-geist text-3xl md:text-4xl tracking-[-0.02em] mt-2">{s.name}</h2></div></div>
              <p className="text-primary/65 mt-6 leading-relaxed">{a.what}</p>
              <p className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/45 mt-8">Typical fixes</p>
              <ul className="mt-3 space-y-2">{a.fixes.map((f) => <li key={f} className="text-sm border-l border-dashed border-primary/25 pl-3">{f}</li>)}</ul>
              {ms.map((m) => (
                <div key={m.key} className="mt-6 rounded-2xl border border-primary/10 bg-white/70 p-5">
                  <div className="flex flex-wrap items-center gap-2"><p className="font-geist text-lg">{m.name}</p><Tag tone={m.lane === 'quick' ? 'public' : 'plain'}>{m.lane === 'quick' ? 'Quick win' : 'Capital project'}</Tag><Tag tone={m.basis === 'cited' ? 'public' : 'modeled'}>{m.basis === 'cited' ? 'Cited' : 'Civic assumption'}</Tag></div>
                  <p className="text-sm text-primary/65 mt-2 leading-relaxed">{m.why}</p>
                  <p className="text-sm mt-3 tabular-nums">Savings {Math.round(m.save[0] * 100)}% to {Math.round(m.save[1] * 100)}% of the {m.pool === 'all' ? 'whole energy bill' : m.pool === 'elec' ? 'electric bill' : 'gas and steam bill'} · cost ${m.cost[0].toFixed(2)} to ${m.cost[1].toFixed(2)} per sq ft</p>
                  {m.sources.length > 0 && <p className="text-xs text-primary/50 mt-2">Sources: {m.sources.map((x, i) => <span key={x.url}>{i ? ' · ' : ''}<a href={x.url} target="_blank" rel="noopener noreferrer" className="underline">{x.label}</a></span>)}</p>}
                </div>
              ))}
            </div>

            <div>
              <div className="rounded-2xl p-6 text-white" style={{ background: INK }}>
                <Eyebrow light>Signs in the City data</Eyebrow>
                <p className="mt-3 text-white/80">{s.signs}</p>
                <div className="grid grid-cols-2 gap-6 mt-6">
                  <div><p className="font-geist text-4xl tabular-nums">{all ? c.n.toLocaleString() : '…'}</p><p className="text-xs text-white/55 mt-1">Chicago buildings show these signs</p></div>
                  <div><p className="font-geist text-4xl tabular-nums" style={{ color: ACCENT }}>{all ? fmt.money(c.spend) : '…'}</p><p className="text-xs text-white/55 mt-1">their energy spend a year (modeled)</p></div>
                </div>
                <p className="text-xs text-white/45 mt-5">Signs mean worth a look, not a confirmed problem. A walkthrough or 12 months of bills confirms it.</p>
              </div>
              <p className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/45 mt-8">Highest scoring of them</p>
              <ul className="mt-3 divide-y divide-primary/10 border-y border-primary/10">
                {all && c.top.map((b) => <li key={b.id}><Link to={`/building/${b.id}?tab=opportunities`} className="flex items-center justify-between gap-3 py-3 hover:bg-primary/[0.03]"><span className="text-sm"><span className="font-medium">{b.name}</span><span className="block text-xs text-primary/50">{b.type} · {b.area}</span></span><ScorePill score={b.score} small /></Link></li>)}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3"><Btn to={`/explorer?fix=${s.key}`}>See all {all ? c.n.toLocaleString() : ''} in the explorer</Btn><Btn to="/contractors" variant="ghost">Find a contractor</Btn></div>
            </div>
          </div>
        </div>
      </section>

      <Section eyebrow="Two lanes" title="Quick wins first, then capital projects" lead="Quick wins cost little per square foot and often pay back within a few years. Capital projects cost more and are best timed with planned replacements. Every building profile now splits its fixes into these two lanes, priced from that building's own reported energy use.">
        <Grid cols={3}>
          {[['Why it matters', `On average, ${'30%'} of the energy used in a commercial building is wasted, according to ENERGY STAR, which also says low- or no-cost measures can cut use by up to 30%.`, 'Gauge', SOURCES.esWaste], ['Honest numbers', 'Cited figures are medians from public studies, not a promise for any one building. Everything else is labeled a Civic assumption.', 'ShieldCheck', null], ['Savings overlap', 'Fixes interact: tuning controls changes what an LED retrofit saves. Never add the ranges together.', 'Layers', null]].map(([t, d, st, src], i) => (
            <Cell key={t as string} stamp={st as string} label={t as string} tone={i % 2 ? 'green' : 'orange'} className="min-h-[240px]"><p className="font-geist text-xl">{t as string}</p><p className="text-sm text-primary/65 mt-3 leading-relaxed">{d as string}</p>{src && <a href={(src as any).url} target="_blank" rel="noopener noreferrer" className="text-xs underline text-primary/50 mt-3 inline-block">{(src as any).label}</a>}</Cell>
          ))}
        </Grid>
      </Section>
      <ClosingCTA title="See your building's fixes" lead="Open any benchmarked Chicago building for its quick wins and capital projects, priced from its own reported energy use." />
    </BrandPage>
  );
}

export default UpgradesPage;
