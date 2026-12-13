import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { loadBuildings, Building, fmt, toCsv, download, matches } from '../../lib/intel';
import { addRecord, updateRecord, deleteRecord, RecordBase } from '../../lib/backend';
import { AppPage, AppHeader, Panel, Stat, ScorePill, ConfDot, SmallBtn, inputCls, Toast, useSession, useRecords, Tag } from './ui';
import { STAGES } from './BuildingProfile';
import { Download, FileText, Trash2, Plus, Bell, X, UploadCloud } from '../../icons';
import { INK, ACCENT } from '../brand';
import { BrandSelect } from '../Select';

/* Watchlist alerts derived from the City's annual data. Honest about what they are. */
export function alertsFor(bs: Building[]) {
  const out: { b: Building; kind: string; text: string; tone: 'orange' | 'green' | 'plain'; basis: 'Reported' | 'Inferred' }[] = [];
  for (const b of bs) {
    const h = b.history.filter((x) => x.wnEui || x.eui);
    const last = h[h.length - 1], prev = h[h.length - 2];
    if (last && prev) {
      const a = (last.wnEui || last.eui)!, p = (prev.wnEui || prev.eui)!;
      const ch = ((a - p) / p) * 100;
      if (ch > 10) out.push({ b, kind: 'Performance', text: `Energy per sq ft rose ${ch.toFixed(0)}% from ${prev.year} to ${last.year}.`, tone: 'orange', basis: 'Reported' });
      if (ch < -10) out.push({ b, kind: 'Performance', text: `Energy per sq ft fell ${Math.abs(ch).toFixed(0)}% from ${prev.year} to ${last.year}. Check whether work was done.`, tone: 'green', basis: 'Reported' });
    }
    if (!/submitted/i.test(b.status)) out.push({ b, kind: 'Compliance', text: `Latest City record: ${b.status}.`, tone: 'orange', basis: 'Reported' });
    if (b.completenessPct < 70) out.push({ b, kind: 'Missing data', text: `${b.completeness.filter((c) => !c.ok).map((c) => c.field).slice(0, 3).join(', ')} missing.`, tone: 'plain', basis: 'Reported' });
    if (b.score >= 60) out.push({ b, kind: 'Opportunity', text: `Scores ${b.score}. Worth a walkthrough.`, tone: 'orange', basis: 'Inferred' });
  }
  return out;
}

function Pipeline({ rows, reload }: { rows: RecordBase[]; reload: () => void }) {
  const open = rows.filter((r) => r.stage !== 'Lost');
  const value = open.filter((r) => r.stage !== 'Won').reduce((s, r) => s + (+r.dealValue || 0), 0);
  const won = rows.filter((r) => r.stage === 'Won');
  const conv = rows.length ? Math.round((won.length / rows.length) * 100) : 0;
  const due = rows.filter((r) => r.nextFollowUp && r.nextFollowUp <= new Date().toISOString().slice(0, 10) && !['Won', 'Lost'].includes(r.stage));
  return (
    <div className="space-y-5">
      <Panel><div className="grid grid-cols-2 md:grid-cols-4 gap-6"><Stat label="Opportunities" value={rows.length} /><Stat label="Open pipeline" value={fmt.money(value)} sub="Sum of your deal values" /><Stat label="Won" value={won.length} sub={`${conv}% of all`} tone="green" /><Stat label="Follow-ups due" value={due.length} tone={due.length ? 'orange' : undefined} /></div></Panel>
      {rows.length === 0 ? <Panel><p className="text-sm text-primary/60">No opportunities yet. Open any building and use the Activity tab, or add from a portfolio below.</p></Panel> : (
        <div className="grid md:grid-cols-3 xl:grid-cols-7 gap-3">
          {STAGES.map((s) => (
            <div key={s} className="rounded-2xl border border-primary/10 bg-white/50 p-3 min-h-[160px]"
              onDragOver={(e) => e.preventDefault()} onDrop={async (e) => { const id = e.dataTransfer.getData('text'); if (id) { await updateRecord('pipeline', id, { stage: s }); reload(); } }}>
              <p className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50 flex justify-between"><span>{s}</span><span>{rows.filter((r) => r.stage === s).length}</span></p>
              <div className="mt-3 space-y-2">
                {rows.filter((r) => r.stage === s).map((r) => (
                  <div key={r.id} draggable onDragStart={(e) => e.dataTransfer.setData('text', r.id!)} className="rounded-xl bg-white border border-primary/10 p-3 text-sm cursor-grab">
                    <Link to={`/building/${r.buildingId}?tab=activity`} className="font-medium hover:underline leading-snug block">{r.buildingName}</Link>
                    <p className="text-xs text-primary/50 mt-1">{r.dealValue ? fmt.money(+r.dealValue) : 'No value'}{r.nextFollowUp ? ` · ${r.nextFollowUp}` : ''}</p>
                    <BrandSelect aria-label="Move stage" value={r.stage} onChange={async (e) => { await updateRecord('pipeline', r.id!, { stage: e.target.value }); reload(); }} className="mt-2 w-full text-xs bg-transparent border border-primary/10 rounded-lg h-7">{STAGES.map((x) => <option key={x}>{x}</option>)}</BrandSelect>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PortfoliosPage() {
  const session = useSession();
  const ports = useRecords('portfolios', session);
  const pipe = useRecords('pipeline', session);
  const [all, setAll] = useState<Building[]>([]);
  const [sp, setSp] = useSearchParams();
  const [toast, setToast] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [importText, setImportText] = useState<string | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => { loadBuildings().then(setAll); }, []);
  const view = sp.get('view') || 'portfolios';
  const activeId = sp.get('p') || ports.rows[0]?.id;
  const active = ports.rows.find((p) => p.id === activeId);
  const bs = useMemo(() => (active?.buildingIds || []).map((id: string) => all.find((b) => b.id === id)).filter(Boolean) as Building[], [active, all]);
  const alerts = useMemo(() => alertsFor(bs), [bs]);
  const hits = useMemo(() => q.length < 2 ? [] : all.filter((b) => matches(b, q)).slice(0, 6), [q, all]);

  if (session === undefined) return <AppPage><div className="pt-32" /></AppPage>;
  if (session === null) return (
    <AppPage>
      <AppHeader eyebrow="Portfolios · Free with an account" title="Group buildings. Rank them. Work the list." lead="Build portfolios from the explorer or by importing addresses, see portfolio KPIs and alerts, run your opportunity pipeline and print a portfolio report." />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-10"><Panel><p className="text-sm text-primary/65">Portfolios and the pipeline are saved to your account, privately.</p><div className="mt-4 flex gap-2"><SmallBtn primary to="/signup">Create free account</SmallBtn><SmallBtn to="/login">Log in</SmallBtn></div></Panel></div>
    </AppPage>
  );

  const create = async () => { const id = await addRecord('portfolios', { name: newName.trim() || 'New portfolio', buildingIds: [], status: 'active' }); setNewName(''); ports.reload(); setSp({ p: id }); };
  const setBuildings = async (ids: string[]) => { await updateRecord('portfolios', active!.id!, { buildingIds: ids }); ports.reload(); };
  const doImport = async () => {
    const lines = (importText || '').split(/\n|;/).map((l) => l.trim()).filter(Boolean);
    const found: string[] = [], missed: string[] = [];
    for (const l of lines) {
      const s = l.toLowerCase().replace(/[.,]/g, '');
      const hit = all.find((b) => b.id === l || b.address.toLowerCase().replace(/[.,]/g, '') === s) || all.find((b) => b.address.toLowerCase().startsWith(s) || s.startsWith(b.address.toLowerCase()));
      hit ? found.push(hit.id) : missed.push(l);
    }
    await setBuildings(Array.from(new Set([...(active!.buildingIds || []), ...found])));
    setImportText(null);
    setToast(`Matched ${found.length} of ${lines.length}${missed.length ? `. Not found: ${missed.slice(0, 3).join(', ')}${missed.length > 3 ? '…' : ''}` : ''}`);
  };
  const tot = { sqft: bs.reduce((s, b) => s + b.sqft, 0), cost: bs.reduce((s, b) => s + (b.annualCost || 0), 0), ghg: bs.reduce((s, b) => s + (b.ghg || 0), 0) };
  const avgScore = bs.length ? Math.round(bs.reduce((s, b) => s + b.score, 0) / bs.length) : 0;
  const ranked = [...bs].sort((a, b) => b.score - a.score);
  const inPipe = new Set(pipe.rows.map((r) => r.buildingId));

  return (
    <AppPage>
      <AppHeader eyebrow="Portfolios" title="Your buildings, ranked and tracked." lead="Portfolio KPIs, alerts from the City's annual data, and your opportunity pipeline, private to your account."
        right={<div className="flex rounded-full border border-primary/15 bg-white p-1">{[['portfolios', 'Portfolios'], ['pipeline', 'Pipeline']].map(([k, l]) => <button key={k} onClick={() => setSp(k === 'pipeline' ? { view: k } : activeId ? { p: activeId } : {})} className={`h-8 px-4 rounded-full text-sm ${view === k ? 'text-white' : ''}`} style={view === k ? { background: INK } : {}}>{l}</button>)}</div>} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-8">
        {view === 'pipeline' ? <Pipeline rows={pipe.rows} reload={pipe.reload} /> : (
          <div className="grid lg:grid-cols-[240px_minmax(0,1fr)] gap-6">
            <aside className="space-y-2">
              {ports.rows.map((p) => <button key={p.id} onClick={() => setSp({ p: p.id! })} className={`w-full text-left rounded-xl px-4 py-3 text-sm border ${p.id === activeId ? 'bg-white border-primary/20' : 'border-transparent hover:bg-white/60'}`}><span className="block font-medium">{p.name}</span><span className="text-xs text-primary/50">{(p.buildingIds || []).length} buildings</span></button>)}
              <form onSubmit={(e) => { e.preventDefault(); create(); }} className="flex gap-2 pt-2"><input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New portfolio" className={`${inputCls} flex-1 min-w-0`} aria-label="New portfolio name" /><button type="submit" className="w-10 h-10 rounded-full text-white grid place-items-center shrink-0" style={{ background: INK }} aria-label="Create portfolio"><Plus className="w-4 h-4" /></button></form>
            </aside>
            {!active ? <Panel><p className="text-sm text-primary/60">Create a portfolio on the left, or select buildings in the <Link to="/explorer" className="underline">explorer</Link> and save them to one.</p></Panel> : (
              <div className="space-y-5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-geist text-2xl">{active.name}</h2>
                  <div className="flex flex-wrap gap-2">
                    <SmallBtn onClick={() => setImportText(importText === null ? '' : null)}><UploadCloud className="w-4 h-4" />Import addresses</SmallBtn>
                    <SmallBtn onClick={() => download(`${active.name}.csv`, toCsv(ranked))} disabled={!bs.length}><Download className="w-4 h-4" />CSV</SmallBtn>
                    <SmallBtn to={`/report/portfolio/${active.id}`} disabled={!bs.length}><FileText className="w-4 h-4" />Portfolio report</SmallBtn>
                    <SmallBtn onClick={async () => { await deleteRecord('portfolios', active.id!); setSp({}); ports.reload(); }}><Trash2 className="w-4 h-4" />Delete</SmallBtn>
                  </div>
                </div>
                {importText !== null && (
                  <Panel title="Import" note="Paste one street address or City benchmarking ID per line, as in a spreadsheet column. Matched against the 3,852 buildings.">
                    <textarea value={importText} onChange={(e) => setImportText(e.target.value)} rows={5} className="w-full rounded-xl border border-primary/15 bg-white p-3 text-sm font-geist-mono" placeholder={'233 S Wacker Dr\n100001'} />
                    <div className="mt-3 flex gap-2"><SmallBtn primary onClick={doImport}>Match and add</SmallBtn><SmallBtn onClick={() => setImportText(null)}>Cancel</SmallBtn></div>
                  </Panel>
                )}
                <div className="relative max-w-md">
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Add a building by name, address or ZIP" className={`${inputCls} w-full`} aria-label="Add a building" />
                  {hits.length > 0 && <div className="absolute z-30 mt-1 w-full bg-white rounded-xl border border-primary/15 shadow-lg">{hits.map((b) => <button key={b.id} onClick={async () => { await setBuildings(Array.from(new Set([...(active.buildingIds || []), b.id]))); setQ(''); }} className="w-full text-left px-3 py-2 text-sm hover:bg-primary/5">{b.name}<span className="block text-xs text-primary/45">{b.address}</span></button>)}</div>}
                </div>
                <Panel><div className="grid grid-cols-2 md:grid-cols-5 gap-6"><Stat label="Buildings" value={bs.length} /><Stat label="Floor area" value={`${(tot.sqft / 1e6).toFixed(2)}M`} sub="sq ft" /><Stat label="Energy spend / yr" value={fmt.money(tot.cost)} sub={<Tag tone="modeled">modeled</Tag>} /><Stat label="Emissions" value={fmt.int(tot.ghg)} sub="tCO2e, reported" /><Stat label="Average score" value={avgScore} tone={avgScore >= 60 ? 'orange' : undefined} /></div></Panel>
                <div className="grid xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)] gap-5">
                  <Panel title="Ranked by opportunity" note="Highest score first">
                    {bs.length === 0 ? <p className="text-sm text-primary/55">No buildings yet.</p> : (
                      <div className="overflow-x-auto"><table className="w-full text-sm min-w-[620px]"><thead className="text-left text-primary/50 font-geist-mono text-[10px] uppercase tracking-[0.14em]"><tr className="border-b border-primary/10"><th className="p-2 font-normal">#</th><th className="p-2 font-normal">Building</th><th className="p-2 font-normal text-right">EUI / median</th><th className="p-2 font-normal text-right">Spend</th><th className="p-2 font-normal">Score</th><th className="p-2 font-normal">Conf.</th><th /></tr></thead>
                        <tbody>{ranked.map((b, i) => <tr key={b.id} className="border-b border-primary/5"><td className="p-2 text-primary/40 tabular-nums">{i + 1}</td><td className="p-2"><Link to={`/building/${b.id}`} className="font-medium hover:underline">{b.name}</Link><p className="text-xs text-primary/45">{b.type}</p></td><td className="p-2 text-right tabular-nums text-xs">{fmt.one(b.eui)} / {fmt.one(b.peerMedian)}</td><td className="p-2 text-right tabular-nums text-xs">{fmt.money(b.annualCost)}</td><td className="p-2"><ScorePill score={b.score} small /></td><td className="p-2"><ConfDot c={b.confidence} /></td>
                          <td className="p-2 whitespace-nowrap text-right">{inPipe.has(b.id) ? <span className="text-xs text-primary/45 mr-2">In pipeline</span> : <button className="text-xs underline mr-3" onClick={async () => { await addRecord('pipeline', { buildingId: b.id, buildingName: b.name, address: b.address, score: b.score, stage: 'Discovered', dealValue: 0, nextFollowUp: '', contact: '', notes: [], tasks: [], status: 'open' }); pipe.reload(); setToast('Added to pipeline'); }}>Track</button>}<button aria-label={`Remove ${b.name}`} onClick={() => setBuildings((active.buildingIds || []).filter((x: string) => x !== b.id))}><X className="w-4 h-4 inline" /></button></td></tr>)}</tbody></table></div>
                    )}
                  </Panel>
                  <Panel title="Alerts" note="From the City's annual release. Permits are checked when you open a building." right={<Bell className="w-4 h-4" />}>
                    {alerts.length === 0 ? <p className="text-sm text-primary/55">Nothing to flag.</p> : <ul className="space-y-3 max-h-[520px] overflow-auto">{alerts.map((a, k) => <li key={k} className="text-sm border-l-2 pl-3" style={{ borderColor: a.tone === 'orange' ? ACCENT : a.tone === 'green' ? '#4F8A5B' : 'rgba(8,46,41,.2)' }}><p className="font-geist-mono text-[10px] uppercase tracking-[0.14em] text-primary/45 flex items-center gap-2">{a.kind}<Tag tone={a.basis === 'Reported' ? 'public' : 'modeled'}>{a.basis === 'Reported' ? 'City record' : 'Civic inference'}</Tag></p><Link to={`/building/${a.b.id}`} className="font-medium hover:underline">{a.b.name}</Link><p className="text-primary/60">{a.text}</p></li>)}</ul>}
                  </Panel>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <Toast msg={toast} onClose={() => setToast(null)} />
    </AppPage>
  );
}

export default PortfoliosPage;
