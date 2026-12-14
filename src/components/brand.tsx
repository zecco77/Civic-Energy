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

/* Sub-page hero, matching the landing page and the contractors page: framed by side rails,
   a two-part chip, a large headline, the lead and buttons on the left; on the right a
   full-height illustration with a liquid-glass card of real Civic facts. */
const HERO_IMG: Partial<Record<string, [string, string]>> = {
  about: ['./lakefront.jpg', '50% 60%'], agreement: ['./cutaway.jpg', '50% 55%'], blog: ['./river.jpg', '50% 55%'],
  careers: ['./rooftop.jpg', '50% 75%'], contractors: ['./rooftop.jpg', '50% 75%'], data: ['./heat-tower.jpg', '60% 45%'],
  methodology: ['./cutaway-tall.jpg', '50% 55%'], platform: ['./cutaway.jpg', '50% 55%'], pricing: ['./lakefront.jpg', '50% 60%'],
  smallbiz: ['./river.jpg', '50% 55%'],
};
const HERO_FACTS = ['3,852 Chicago buildings', 'City records, 2014 to 2023', 'ComEd and Peoples Gas rebates', 'Paid only from verified savings'];
// Each page's card sums up that page's own content.
type CardVariant = 'list' | 'steps' | 'stat' | 'chips' | 'rows' | 'tiles';
const HERO_STYLE: Record<string, { v: CardVariant; stat?: [string, string]; place?: string }> = {
  'About Civic Energy': { v: 'stat', stat: ['3,852', 'Chicago buildings in the City data'], place: 'items-end justify-start' },
  'Agreements': { v: 'steps', place: 'items-center justify-end' },
  'Careers': { v: 'chips', place: 'items-end justify-center' },
  'Chicago Building Intelligence Report': { v: 'stat', stat: ['28,329', 'yearly energy reports, 2014 to 2023'], place: 'items-start justify-end' },
  'Data sources': { v: 'steps', place: 'items-end justify-start' },
  'Free tool · Chicago benchmarking checklist': { v: 'list', place: 'items-center justify-center' },
  'Free tool · Retrofit ROI calculator': { v: 'tiles', place: 'items-end justify-end' },
  'Free tools': { v: 'tiles', place: 'items-center justify-start' },
  'How it works': { v: 'steps', place: 'items-center justify-end' },
  'Library': { v: 'chips', place: 'items-start justify-start' },
  'Methodology': { v: 'steps', place: 'items-end justify-center' },
  'Pricing': { v: 'rows', place: 'items-center justify-center' },
  'Resources': { v: 'tiles', place: 'items-end justify-end' },
  'Small business & home': { v: 'stat', stat: ['50,000 sq ft', 'The City only tracks buildings above this size'], place: 'items-start justify-end' },
  'Solutions': { v: 'tiles', place: 'items-center justify-start' },
  'Upgrades': { v: 'chips', place: 'items-end justify-start' },
  'Why Civic': { v: 'steps', place: 'items-center justify-end' },
  'For energy consultants': { v: 'list', place: 'items-end justify-start' },
  'For ESCOs and retrofit providers': { v: 'steps', place: 'items-center justify-end' },
  'For building owners': { v: 'rows', place: 'items-end justify-center' },
  'For property managers': { v: 'tiles', place: 'items-center justify-start' },
  'For real estate investors': { v: 'chips', place: 'items-start justify-end' },
  'Developers · Open data API': { v: 'stat', stat: ['3,852', 'buildings in one JSON file'], place: 'items-end justify-start' },
};
const HERO_CARD: Record<string, [string, string[]]> = {
  'About Civic Energy': ['Civic in short', ['Chicago-based, founder-funded', 'City data turned into a ranked plan', 'A licensed contractor for each fix', 'Paid only when savings show up']],
  'Agreements': ['How signing works', ['Fill in the details online', 'Sign as owner or contractor', 'Civic countersigns after review', 'Templates: have a lawyer review']],
  'Careers': ['First roles, when we hire', ['Building energy engineering', 'Contractor partnerships', 'Product', 'Chicago team']],
  'Chicago Building Intelligence Report': ['Inside the report', ['Every benchmarked building', 'By type, neighborhood and year', 'Computed from City records', 'Runs in your browser']],
  'Data sources': ['Where the numbers come from', ['City benchmarking, 2014 to 2023', 'Your bills and utility data', 'Cook County Assessor records', 'City building permits']],
  'Free tool · Chicago benchmarking checklist': ['The checklist', ["Steps from the City's guidance", 'Report by June 1 each year', 'Progress saved in this browser', 'No account needed']],
  'Free tool · Retrofit ROI calculator': ['You enter', ['Yearly energy spend', 'Expected savings', 'Project cost', 'Payback, ROI and NPV out']],
  'Free tools': ['Free with public data', ['Building explorer and map', 'Compare up to 4 buildings', 'Retrofit ROI calculator', 'Benchmarking checklist']],
  'How it works': ['Four steps, one partner', ['Diagnose the waste', 'Plan by payback, rebates stacked', 'Fix with a licensed contractor', 'Verify on the bill']],
  'Library': ['In the library', ['Benchmarking guides', 'ComEd and Peoples Gas rebates', 'C-PACE financing', 'Practical fixes']],
  'Methodology': ['How a number is made', ['Energy reported to the City', 'Priced at ComEd and Peoples Gas rates', 'Compared with similar buildings', 'Your bills replace estimates']],
  'Pricing': ['Per building', ['Fine checker: Free', 'Portfolio: $1,800 a year', 'Filing pack: $900', 'Project fee: 2%, never the owner']],
  'Resources': ['Open, no email form', ['Chicago Building Intelligence Report', 'Methods in full', 'Free tools', 'Guides and insights']],
  'Small business & home': ['Four numbers, a free estimate', ['For buildings under 50,000 sq ft', 'Shops, restaurants, homes, two-flats', 'Free ComEd and Peoples Gas help', 'A plan to keep the savings']],
  'Solutions': ['Built for', ['Energy consultants', 'ESCOs and retrofit firms', 'Owners and property managers', 'Real estate investors']],
  'Upgrades': ['Six building systems', ['Quick tune-ups to capital projects', 'Savings with the source cited', 'Buildings showing the signs', 'Rebates for each fix']],
  'Why Civic': ['What Civic adds', ['A short list worth fixing', 'A number an owner trusts', 'A project that gets done', 'Savings verified on the bill']],
  'For energy consultants': ['For consultants', ['Ranked, sourced prospect lists', 'Client-ready building profiles', 'A pipeline to work them', 'CSV export']],
  'For ESCOs and retrofit providers': ['For retrofit firms', ['Buildings ranked by opportunity', 'Scenarios with your own costs', 'Payback, NPV and sensitivity', 'Ready for the first call']],
  'For building owners': ['For owners', ['Fine checker: Free', 'Compliance: $1,800 a building', 'Contractor intros: no fee', 'Fee: from verified savings']],
  'For property managers': ['For managers', ['Every building, every city', 'Limit, gap and fine', 'Deadlines in one list', 'A board report in one click']],
  'Developers · Open data API': ['The open data API', ['No key needed', 'Latest record per building', 'Full reporting history', 'Rebuilt on every release']],
  'For real estate investors': ['Before you bid', ['Energy cost per sq ft', 'Trend and peers', 'Emissions', 'Data gaps called out']],
};

export function PageHero({ eyebrow, title, lead, children, art, facts, photo, cardTitle }: { eyebrow: string; title: ReactNode; lead?: ReactNode; children?: ReactNode; art?: ArtKind; facts?: string[]; photo?: [string, string]; cardTitle?: string }) {
  const [img, pos] = photo || HERO_IMG[art || ''] || ['./hero-park.jpg', '50% 70%'];
  const st = HERO_STYLE[eyebrow] || { v: 'list' as CardVariant, place: 'items-center justify-center' };
  const card: [string, string[]] = facts ? [cardTitle || 'Built on City data', facts] : HERO_CARD[eyebrow] || ['Built on City data', HERO_FACTS];
  const [a, ...rest] = eyebrow.split(/\s*·\s*/);
  const b = rest.join(' · ') || 'Chicago';
  return (
    <section className="border-b border-primary/10">
      <div className="max-w-6xl mx-auto border-x border-primary/10 grid lg:grid-cols-[1.05fr_1fr]">
        <div className="px-6 md:px-12 pt-24 md:pt-28 pb-14 lg:border-r border-primary/10 min-w-0">
          <span className="inline-flex items-center gap-2.5 rounded-full p-1 pr-3.5 font-geist-mono text-[10.5px] uppercase tracking-[0.16em] text-white" style={{ background: INK }}>
            <span className="rounded-full px-2.5 py-1" style={{ background: SAGE, color: INK }}>{a}</span>{b}
          </span>
          <motion.h1 initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} className="font-geist text-[38px] md:text-[54px] tracking-[-0.035em] leading-[1.03] mt-7 max-w-xl">{title}</motion.h1>
          {lead && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="text-[15px] md:text-base text-primary/60 leading-relaxed mt-6 max-w-md">{lead}</motion.p>}
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </div>
        <div className="relative overflow-hidden min-h-[380px] lg:min-h-[480px]">
          <motion.img src={img} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: pos }} initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 1.6, ease: [0.2, 0.8, 0.2, 1] }} />
          <div className={`relative h-full flex p-6 md:p-10 ${st.place || 'items-center justify-center'}`}>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.7 }} className="w-full max-w-[320px] rounded-[28px] p-5 border-[1.5px] border-white/80 backdrop-blur-2xl backdrop-saturate-150" style={{ background: 'linear-gradient(145deg, rgba(255,255,255,0.9), rgba(255,255,255,0.66))', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.95), 0 24px 60px rgba(8,46,41,0.25)' }}>
              <p className="font-geist-mono text-[10.5px] uppercase tracking-[0.16em] text-primary/50">{card[0]}</p>
              {st.v === 'stat' && st.stat && <div className="mt-3"><p className="font-geist text-[40px] leading-none tracking-[-0.03em]">{st.stat[0]}</p><p className="text-xs text-primary/55 mt-1.5">{st.stat[1]}</p></div>}
              {(st.v === 'list' || st.v === 'stat') && (
                <ul className={`${st.v === 'stat' ? 'mt-4 pt-4 border-t border-primary/10' : 'mt-4'} space-y-2.5`}>
                  {card[1].map((t) => <li key={t} className="flex items-center gap-2.5 text-sm"><span className="w-5 h-5 rounded-full grid place-items-center shrink-0" style={{ background: SAGE }}><svg viewBox="0 0 24 24" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></span>{t}</li>)}
                </ul>
              )}
              {st.v === 'steps' && (
                <ol className="mt-3">
                  {card[1].map((t, k) => <li key={t} className={`flex items-center gap-3 py-2.5 text-sm ${k ? 'border-t border-primary/10' : ''}`}><span className="font-geist text-xl tracking-tight w-7 shrink-0" style={{ color: k === 0 ? ACCENT : INK }}>{String(k + 1).padStart(2, '0')}</span>{t}</li>)}
                </ol>
              )}
              {st.v === 'chips' && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {card[1].map((t, k) => <span key={t} className="rounded-full px-3 py-1.5 text-[13px] border" style={k === 0 ? { background: INK, color: '#fff', borderColor: INK } : { background: 'rgba(255,255,255,0.85)', borderColor: 'rgba(8,46,41,0.12)' }}>{t}</span>)}
                </div>
              )}
              {st.v === 'rows' && (
                <div className="mt-3">
                  {card[1].map((t, k) => { const [l, v] = t.split(': '); return <div key={t} className={`flex items-baseline justify-between gap-4 py-2.5 ${k ? 'border-t border-primary/10' : ''}`}><span className="text-sm text-primary/65">{l}</span><span className="font-geist text-lg tracking-tight text-right" style={{ color: k === 0 ? ACCENT : INK }}>{v}</span></div>; })}
                </div>
              )}
              {st.v === 'tiles' && (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {card[1].map((t, k) => <div key={t} className="rounded-2xl p-3 min-h-[74px] flex flex-col justify-between text-[13px] leading-snug" style={k === 0 ? { background: INK, color: '#fff' } : { background: 'rgba(255,255,255,0.85)', border: '1px solid rgba(8,46,41,0.08)' }}><span className="font-geist-mono text-[10px] opacity-60">{String(k + 1).padStart(2, '0')}</span>{t}</div>)}
                </div>
              )}
            </motion.div>
          </div>
        </div>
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
  'Building report': ['FileText', '$149 report', 'green'],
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
