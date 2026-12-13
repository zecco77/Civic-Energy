import { PageArt, ArtKind } from './PageArt';
import { Stamp } from '../icons';
import { IsoFigure, hasFigure } from '../figures/IsoFigure';
import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';

/* Shared brand pieces so every internal page reads like the landing page:
   cream paper, a mono eyebrow, a light Geist headline, dashed section rules, green pill buttons. */

export const INK = '#082E29';
export const ACCENT = '#FF7500';
export const SAGE = '#C9D1BC';
export const PAPER = '#F6F5EC';

export function BrandPage({ children }: { children: ReactNode }) {
  return <div className="min-h-screen text-primary" style={{ background: PAPER }}>{children}</div>;
}

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <p className={`font-geist-mono text-[11px] uppercase tracking-[0.2em] ${light ? 'text-white/55' : 'text-primary/50'}`}>{children}</p>;
}

export function PageHero({ eyebrow, title, lead, children, art }: { eyebrow: string; title: ReactNode; lead?: ReactNode; children?: ReactNode; art?: ArtKind }) {
  return (
    <section className="pt-28 md:pt-32 pb-14 md:pb-16 border-b border-dashed border-primary/20 overflow-hidden">
      <div className={`max-w-6xl mx-auto px-6 ${art ? 'grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-10 lg:gap-12 items-center' : ''}`}>
        <div>
          <Eyebrow>{eyebrow}</Eyebrow>
          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className={`font-geist leading-[1.02] tracking-[-0.03em] mt-5 max-w-4xl ${art ? 'text-[40px] sm:text-[52px] md:text-[60px]' : 'text-[40px] sm:text-[56px] md:text-[72px]'}`}>{title}</motion.h1>
          {lead && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="text-lg text-primary/60 mt-6 max-w-2xl leading-relaxed">{lead}</motion.p>}
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </div>
        {art && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.15 }} className={hasFigure(art) ? 'min-w-0' : 'h-[260px] sm:h-[320px] lg:h-[400px] -mx-2 lg:mx-0'}>
            {hasFigure(art) ? <IsoFigure name={art} /> : <PageArt kind={art} />}
          </motion.div>
        )}
      </div>
    </section>
  );
}

export function Section({ eyebrow, title, lead, children, id, dark = false }: { eyebrow?: string; title?: ReactNode; lead?: ReactNode; children?: ReactNode; id?: string; dark?: boolean }) {
  return (
    <section id={id} className={`py-20 md:py-24 border-b border-dashed ${dark ? 'border-white/10 text-white' : 'border-primary/20'}`} style={dark ? { background: INK } : {}}>
      <div className="max-w-6xl mx-auto px-6">
        {(eyebrow || title || lead) && (
          <motion.div initial={{ opacity: 0.2, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: 0.7 }} className="max-w-3xl mb-12">
            {eyebrow && <Eyebrow light={dark}>{eyebrow}</Eyebrow>}
            {title && <h2 className="font-geist text-3xl md:text-5xl tracking-[-0.02em] leading-[1.05] mt-4">{title}</h2>}
            {lead && <p className={`mt-4 leading-relaxed ${dark ? 'text-white/65' : 'text-primary/60'}`}>{lead}</p>}
          </motion.div>
        )}
        {children}
      </div>
    </section>
  );
}

export function Btn({ to, href, children, variant = 'primary', onClick }: { to?: string; href?: string; children: ReactNode; variant?: 'primary' | 'ghost' | 'light'; onClick?: () => void }) {
  const cls = `inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full text-[15px] font-medium transition-transform hover:-translate-y-0.5 ${variant === 'primary' ? 'text-white shadow-[0_10px_24px_-12px_rgba(8,46,41,.6)]' : variant === 'light' ? 'bg-white' : 'border border-primary/25 hover:bg-primary/5'}`;
  const style = variant === 'primary' ? { background: INK } : variant === 'light' ? { color: INK } : {};
  if (to) return <Link to={to} className={cls} style={style}>{children}</Link>;
  if (href) return <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className={cls} style={style}>{children}</a>;
  return <button onClick={onClick} className={cls} style={style}>{children}</button>;
}

/* A bordered grid like the landing page's comparison grid. */
export function Grid({ cols = 3, children }: { cols?: 2 | 3 | 4; children: ReactNode }) {
  const c = cols === 4 ? 'md:grid-cols-4' : cols === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3';
  return <div className={`grid grid-cols-1 sm:grid-cols-2 ${c} border-t border-l border-primary/15`}>{children}</div>;
}

/* Stamp for each concept card, by its title. Orange and green alternate within each grid. */
const CARD_STAMPS: Record<string, [string, string, 'orange' | 'green']> = {
  'Free to start': ['Gift', 'Free', 'orange'],
  'Every rebate stacked': ['Coins', 'Rebates', 'green'],
  'No savings, no fee': ['Scale', 'Fee', 'orange'],
  'Big buildings must report, not fix': ['Building2', 'Report', 'orange'],
  'A small share of buildings, a big share of energy': ['Zap', 'Energy', 'green'],
  'The ratings are public': ['Star', 'Rating', 'orange'],
  'Local money matters more': ['Landmark', 'Incentives', 'green'],
  'Estimates are labelled': ['Info', 'Labels', 'orange'],
  'Licenses are checked': ['ShieldCheck', 'Licence', 'green'],
  'No invented ratings': ['EyeOff', 'Honest', 'orange'],
  'Free help first': ['Handshake', 'Help', 'green'],
  '1. Start with reported use': ['FileText', 'Reported', 'orange'],
  '2. Price it': ['DollarSign', 'Rates', 'green'],
  '3. Estimate the waste': ['Gauge', 'Waste', 'orange'],
  '4. Keep it realistic': ['Target', 'Range', 'green'],
  '5. Split it by cause': ['BarChart3', 'Causes', 'orange'],
  '6. Compare with peers': ['Users', 'Peers', 'green'],
  'High': ['Receipt', 'High', 'orange'],
  'Medium': ['Map', 'Medium', 'green'],
  'Low': ['ClipboardList', 'Low', 'orange'],
  'Utility rates': ['Plug', 'Rates', 'orange'],
  'Weather': ['Thermometer', 'Weather', 'green'],
  'Permits': ['FileSignature', 'Permits', 'orange'],
  'Full insights': ['Search', 'Free insights', 'orange'],
  'Building report': ['FileText', '$99 report', 'green'],
  'Plan and baseline': ['ClipboardCheck', 'Plan', 'orange'],
  'Shared savings': ['Scale', 'Shared savings', 'green'],
  'Bills check': ['Receipt', 'Bills check', 'green'],
  'You and Civic': ['Handshake', 'Agreement', 'orange'],
  'Civic and each contractor': ['HardHat', 'Partner', 'green'],
  'You and the contractor': ['Wrench', 'Install', 'orange'],
  'Find the building': ['Search', 'Step 1', 'orange'],
  'See the loss': ['Gauge', 'Step 2', 'green'],
  'Pick the fixes': ['ClipboardList', 'Step 3', 'orange'],
  'Get matched': ['Wrench', 'Step 4', 'green'],
  'Sign': ['FileSignature', 'Step 5', 'orange'],
  'Verify': ['BadgeCheck', 'Step 6', 'green'],
};
export const stampOf = (title: string) => { const s = CARD_STAMPS[title]; return s ? { stamp: s[0], label: s[1], tone: s[2] } : {}; };

export function Cell({ children, dark = false, className = '', stamp, label, tone }: { children: ReactNode; dark?: boolean; className?: string; stamp?: string; label?: string; tone?: 'orange' | 'green' }) {
  return (
    <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className={`border-r border-b border-primary/15 p-6 md:p-7 ${dark ? 'text-white' : ''} ${className}`} style={dark ? { background: INK } : {}}>
      {stamp && <Stamp name={stamp} label={label} tone={tone} width={112} className="mb-5" />}
      {children}
    </motion.div>
  );
}

/* The closing call to action every page ends with. */
export function ClosingCTA({ title = 'See what your building is losing', lead = 'Full insights free from the City of Chicago data, in seconds. No savings, no fee.' }: { title?: string; lead?: string }) {
  return (
    <section className="py-24" style={{ background: INK }}>
      <div className="max-w-6xl mx-auto px-6 text-center text-white">
        <h2 className="font-geist text-4xl md:text-5xl tracking-[-0.02em]">{title}</h2>
        <p className="text-white/65 mt-4 max-w-xl mx-auto">{lead}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Btn to="/search" variant="light">Find my building</Btn>
          <Link to="/small-business" className="inline-flex items-center h-12 px-6 rounded-full border border-white/30 text-white text-[15px]">Small business &amp; home</Link>
        </div>
      </div>
    </section>
  );
}
