import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProfile, saveProfile, listRecords, RecordBase } from '../lib/backend';
import { Stamp } from '../icons';
import { BrandSelect } from './Select';

const INK = '#082E29';
const when = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '');

/** Account settings that really save to the profile. */
export function ProfileSettings({ email }: { email: string }) {
  const [p, setP] = useState({ firstName: '', lastName: '', company: '', role: 'Building owner' });
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  useEffect(() => { getProfile().then((x) => x && setP((o) => ({ ...o, ...x } as any))).catch(() => {}); }, []);
  const input = 'w-full h-10 px-3 rounded-xl border border-primary/15 bg-white text-sm focus:border-primary/40 outline-none';
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setState('saving');
    try { const cur = (await getProfile().catch(() => null)) || {}; await saveProfile({ ...cur, ...p }); setState('saved'); }
    catch { setState('error'); }
  };
  return (
    <form onSubmit={save} className="bg-white/70 rounded-2xl border border-primary/10 p-5 md:p-6 space-y-5 max-w-2xl">
      <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/55">Account settings</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label htmlFor="s-first" className="block font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/55 mb-1.5">First name</label><input id="s-first" className={input} value={p.firstName} onChange={(e) => { setP({ ...p, firstName: e.target.value }); setState('idle'); }} /></div>
        <div><label htmlFor="s-last" className="block font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/55 mb-1.5">Last name</label><input id="s-last" className={input} value={p.lastName} onChange={(e) => { setP({ ...p, lastName: e.target.value }); setState('idle'); }} /></div>
      </div>
      <div><label htmlFor="s-co" className="block font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/55 mb-1.5">Company</label><input id="s-co" className={input} value={p.company || ''} onChange={(e) => { setP({ ...p, company: e.target.value }); setState('idle'); }} /></div>
      <div>
        <label htmlFor="s-role" className="block font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/55 mb-1.5">I am a</label>
        <BrandSelect id="s-role" className={input} value={p.role || 'Building owner'} onChange={(e) => { setP({ ...p, role: e.target.value }); setState('idle'); }}>
          {['Building owner', 'Property or facility manager', 'Condo board member', 'Small business owner', 'Homeowner', 'Contractor', 'Other'].map((r) => <option key={r}>{r}</option>)}
        </BrandSelect>
      </div>
      <div><label className="block font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/55 mb-1.5">Email</label><p className="h-10 px-3 flex items-center rounded-xl bg-primary/[0.04] text-sm text-primary/60">{email || 'From your sign-in'}</p></div>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={state === 'saving'} className="h-9 px-4 rounded-full text-white text-[13px] font-medium disabled:opacity-60" style={{ background: INK }}>{state === 'saving' ? 'Saving...' : 'Save changes'}</button>
        {state === 'saved' && <span className="text-sm text-[#4F8A5B]">Saved</span>}
        {state === 'error' && <span className="text-sm text-[#C9584A]">Could not save. Try again.</span>}
      </div>
    </form>
  );
}

/** The owner's reports and agreements, with their status. */
export function ProfileRecords() {
  const [orders, setOrders] = useState<RecordBase[] | null>(null);
  const [agreements, setAgreements] = useState<RecordBase[] | null>(null);
  useEffect(() => {
    listRecords('orders').then(setOrders).catch(() => setOrders([]));
    listRecords('agreements').then(setAgreements).catch(() => setAgreements([]));
  }, []);
  const Row = ({ r, title, sub }: { r: RecordBase; title: string; sub: string }) => (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4 border-b border-black/5 last:border-0">
      <div className="min-w-0"><p className="font-medium text-primary truncate">{title}</p><p className="text-sm text-primary/55">{sub}</p></div>
      <span className="text-xs px-3 py-1 rounded-full bg-primary/[0.06] text-primary/75">{r.status}</span>
    </li>
  );
  return (
    <div className="space-y-6">
      <div className="bg-white/70 rounded-2xl border border-primary/10 p-5 md:p-6">
        <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/55">Plans</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {[['Search', 'Fine checker', 'Free', 'This and next period\'s fine under any of 7 city laws.', '/check', 'Check a building'], ['ClipboardList', 'Compliance', '$1,800 per building a year', 'Every building\'s limit, gap, fine and plan, across cities.', '/compliance', 'Open compliance'], ['FileText', 'Filing pack', '$900 per filing', 'The numbers your certifying engineer needs.', '/contact', 'Ask about filing'], ['Wrench', 'Upgrades', 'No fee to you', 'Contractors pay 2% on completed projects.', '/contractors', 'Get quotes']].map(([icon, t, tag, d, to, cta], i) => (
            <div key={t} className="rounded-2xl border border-black/[0.06] p-5 flex flex-col">
              <Stamp name={icon} tone={i % 2 ? 'green' : 'orange'} width={84} />
              <p className="font-medium mt-4">{t}</p>
              <p className="text-xs text-primary/50">{tag}</p>
              <p className="text-sm text-primary/60 mt-2 flex-1">{d}</p>
              <Link to={to} className="text-sm underline underline-offset-4 mt-3">{cta}</Link>
            </div>
          ))}
        </div>
        <p className="text-xs text-primary/45 mt-4">Early-access prices. <Link to="/pricing" className="underline">See all plans</Link>.</p>
      </div>
      <div className="bg-white/70 rounded-2xl border border-primary/10 p-5 md:p-6">
        <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/55">Your workspace</h2>
        <p className="text-sm text-primary/55 mt-1">Free during early access.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">
          {[['/compliance', 'Compliance', 'Every building, every city\'s limit'], ['/cities', 'Cities and laws', 'Rules, fines and deadlines in 7 cities'], ['/workspace', 'Team workspace', 'Shared portfolios, tasks, branding, audit log'], ['/explorer', 'Building explorer', 'Filter, map and export Chicago buildings'], ['/portfolios', 'Portfolios and pipeline', 'Saved buildings, alerts, follow-ups'], ['/compare', 'Compare buildings', 'Up to 4 side by side'], ['/assistant', 'Civic assistant', 'Ask the building data'], ['/tools/roi', 'ROI calculator', 'Payback, NPV and ROI'], ['/tools/benchmarking-checklist', 'Benchmarking checklist', 'The City filing, step by step'], ['/developers', 'Open data API', 'Every building as JSON']].map(([to, t, d]) => (
            <Link key={to} to={to} className="rounded-xl border border-primary/10 bg-white p-4 hover:border-primary/30 transition-colors"><p className="font-medium text-primary">{t}</p><p className="text-sm text-primary/55 mt-0.5">{d}</p></Link>
          ))}
        </div>
      </div>
      <div className="bg-white/70 rounded-2xl border border-primary/10 p-5 md:p-6">
        <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/55">Report orders</h2>
        {orders === null ? <p className="text-primary/50 mt-4">Loading...</p> : orders.length === 0 ? (
          <p className="text-primary/60 mt-4">No reports yet. <Link to="/compliance/report" className="underline">Make a board report</Link> from your compliance buildings.</p>
        ) : <ul className="mt-2">{orders.map((r) => <Row key={r.id} r={r} title={`${r.kind}: ${r.building || r.address}`} sub={`$${r.price} · ordered ${when(r.createdAt)} · ref ${String(r.id).slice(0, 8).toUpperCase()}`} />)}</ul>}
      </div>
      <div className="bg-white/70 rounded-2xl border border-primary/10 p-5 md:p-6">
        <h2 className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/55">Agreements</h2>
        {agreements === null ? <p className="text-primary/50 mt-4">Loading...</p> : agreements.length === 0 ? (
          <p className="text-primary/60 mt-4">No agreements yet. <Link to="/agreement" className="underline">Sign with Civic</Link>.</p>
        ) : <ul className="mt-2">{agreements.map((r) => <Row key={r.id} r={r} title={`${r.kind}: ${r.party}`} sub={`Signed by ${r.signer} on ${when(r.signedAt)}${r.share ? ` · ${r.share}% for ${r.term} months` : ''} · ref ${String(r.id).slice(0, 8).toUpperCase()}`} />)}</ul>}
      </div>
    </div>
  );
}
