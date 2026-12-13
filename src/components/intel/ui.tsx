import { ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eyebrow, INK, ACCENT, PAPER } from '../brand';
import { onSession, Session, listRecords, addRecord, updateRecord, RecordBase } from '../../lib/backend';
import { Building, scoreBand } from '../../lib/intel';
import { Plus, Check, X } from '../../icons';

export const GOOD = '#4F8A5B';

/* App pages (explorer, profile, portfolios, assistant) share this compact header
   instead of the marketing hero: same paper, mono eyebrow, light Geist headline. */
export function AppHeader({ eyebrow, title, lead, right }: { eyebrow: string; title: ReactNode; lead?: ReactNode; right?: ReactNode }) {
  return (
    <div className="pt-20 md:pt-24 pb-8 border-b border-dashed border-primary/20">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-3xl">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="font-geist text-[34px] md:text-[44px] leading-[1.05] tracking-[-0.025em] mt-3 text-primary">{title}</h1>
          {lead && <p className="text-primary/60 mt-3 text-[15px] leading-relaxed max-w-2xl">{lead}</p>}
        </div>
        {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
      </div>
    </div>
  );
}

export function AppPage({ children }: { children: ReactNode }) {
  return <div className="min-h-screen text-primary" style={{ background: PAPER }}>{children}</div>;
}

export function Panel({ title, note, children, className = '', right }: { title?: ReactNode; note?: ReactNode; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <section className={`bg-white/70 border border-primary/10 rounded-2xl p-5 md:p-6 ${className}`}>
      {(title || right) && (
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            {title && <p className="font-geist-mono text-[11px] uppercase tracking-[0.18em] text-primary/55">{title}</p>}
            {note && <p className="text-xs text-primary/45 mt-1">{note}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'orange' | 'green' }) {
  return (
    <div className="border-l border-dashed border-primary/20 pl-4">
      <p className="font-geist-mono text-[10px] uppercase tracking-[0.18em] text-primary/50">{label}</p>
      <p className="font-geist text-[26px] tracking-tight mt-1" style={{ color: tone === 'orange' ? ACCENT : tone === 'green' ? GOOD : INK }}>{value}</p>
      {sub && <p className="text-xs text-primary/50 mt-0.5">{sub}</p>}
    </div>
  );
}

export function ScorePill({ score, small = false }: { score: number; small?: boolean }) {
  const band = scoreBand(score);
  const bg = band === 'High' ? ACCENT : band === 'Medium' ? '#F3C89A' : '#DDE3D3';
  const fg = band === 'High' ? '#fff' : INK;
  return <span className={`inline-flex items-center gap-1.5 rounded-full font-geist-mono tabular-nums ${small ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1'}`} style={{ background: bg, color: fg }}>{score}<span className="opacity-70">{band}</span></span>;
}

export function ConfDot({ c }: { c: 'High' | 'Medium' | 'Low' }) {
  const col = c === 'High' ? GOOD : c === 'Medium' ? '#C9A227' : '#B85C38';
  return <span className="inline-flex items-center gap-1.5 text-xs text-primary/65"><span className="w-2 h-2 rounded-full" style={{ background: col }} />{c}</span>;
}

export function Tag({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'modeled' | 'public' | 'private' }) {
  const s = tone === 'modeled' ? { background: '#FFF1E3', color: '#A34B00' } : tone === 'public' ? { background: '#E8EEDF', color: '#355E3B' } : tone === 'private' ? { background: '#E6ECEB', color: INK } : { background: 'rgba(8,46,41,.06)', color: INK };
  return <span className="inline-flex items-center rounded-full px-2 py-0.5 font-geist-mono text-[10px] uppercase tracking-[0.12em]" style={s}>{children}</span>;
}

export function SmallBtn({ children, onClick, to, primary = false, disabled = false, title }: { children: ReactNode; onClick?: () => void; to?: string; primary?: boolean; disabled?: boolean; title?: string }) {
  const cls = `inline-flex items-center gap-2 h-9 px-4 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap ${disabled ? 'opacity-40 pointer-events-none' : ''} ${primary ? 'text-white hover:opacity-90' : 'border border-primary/20 bg-white hover:bg-primary/5 text-primary'}`;
  const style = primary ? { background: INK } : {};
  if (to) return <Link to={to} className={cls} style={style} title={title}>{children}</Link>;
  return <button type="button" onClick={onClick} className={cls} style={style} disabled={disabled} title={title}>{children}</button>;
}

export const inputCls = 'h-10 rounded-xl border border-primary/15 bg-white px-3 text-sm text-primary placeholder:text-primary/35 focus:outline-none focus:border-primary/40';

export function useSession() {
  const [s, setS] = useState<Session | null | undefined>(undefined);
  useEffect(() => onSession(setS), []);
  return s; // undefined while loading
}

export function useRecords(kind: 'portfolios' | 'pipeline' | 'searches', session: Session | null | undefined) {
  const [rows, setRows] = useState<RecordBase[]>([]);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!session) { setRows([]); return; }
    listRecords(kind).then(setRows).catch(() => setRows([]));
  }, [kind, session?.id, tick]);
  return { rows, reload: () => setTick((t) => t + 1), setRows };
}

/* Add one or more buildings to a named portfolio (creates it if needed). */
export function AddToPortfolio({ ids, onDone, up = false }: { ids: string[]; onDone?: (msg: string) => void; up?: boolean }) {
  const session = useSession();
  const { rows, reload } = useRecords('portfolios', session);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  if (session === null) return <SmallBtn to="/signup" title="Portfolios are free with an account"><Plus className="w-4 h-4" />Save to portfolio</SmallBtn>;
  const add = async (p?: RecordBase) => {
    setBusy(true);
    try {
      if (p) {
        const next = Array.from(new Set([...(p.buildingIds || []), ...ids]));
        await updateRecord('portfolios', p.id!, { buildingIds: next });
        onDone?.(`Added to ${p.name}`);
      } else {
        const n = name.trim() || 'My portfolio';
        await addRecord('portfolios', { name: n, buildingIds: ids, status: 'active' });
        onDone?.(`Saved to ${n}`);
      }
      reload(); setOpen(false); setName('');
    } finally { setBusy(false); }
  };
  return (
    <div className="relative">
      <SmallBtn onClick={() => setOpen(!open)} disabled={!ids.length}><Plus className="w-4 h-4" />Save to portfolio</SmallBtn>
      {open && (
        <div className={`absolute right-0 ${up ? 'bottom-full mb-2' : 'mt-2'} w-72 bg-white border border-primary/15 rounded-2xl shadow-[0_20px_40px_rgba(8,46,41,0.12)] p-3 z-40`}>
          <div className="flex items-center justify-between px-1 pb-2"><p className="font-geist-mono text-[10px] uppercase tracking-[0.18em] text-primary/50">Your portfolios</p><button onClick={() => setOpen(false)} aria-label="Close"><X className="w-4 h-4" /></button></div>
          <div className="max-h-48 overflow-auto">
            {rows.length === 0 && <p className="text-xs text-primary/50 px-1 py-2">No portfolios yet.</p>}
            {rows.map((p) => (
              <button key={p.id} disabled={busy} onClick={() => add(p)} className="w-full text-left px-2 py-2 rounded-lg hover:bg-primary/5 text-sm flex justify-between"><span>{p.name}</span><span className="text-primary/45 text-xs">{(p.buildingIds || []).length}</span></button>
            ))}
          </div>
          <div className="flex gap-2 mt-2 pt-2 border-t border-dashed border-primary/15">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New portfolio name" className={`${inputCls} h-9 flex-1`} />
            <button disabled={busy} onClick={() => add()} className="h-9 px-3 rounded-full text-white text-xs" style={{ background: INK }}><Check className="w-4 h-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Toast({ msg, onClose }: { msg: string | null; onClose: () => void }) {
  useEffect(() => { if (!msg) return; const t = setTimeout(onClose, 3200); return () => clearTimeout(t); }, [msg]);
  if (!msg) return null;
  return <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] rounded-full px-5 py-3 text-sm text-white shadow-lg" style={{ background: INK }}>{msg}</div>;
}

export function openInDashboard(b: Building) {
  window.dispatchEvent(new CustomEvent('civic:open', { detail: b.latest }));
}

export const SAMPLE_NOTE = 'Modeled from public data at typical rates. Not a guarantee of savings.';
