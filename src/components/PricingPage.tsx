import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown } from '../icons';
import { BrandPage, PageHero, Section, Btn, Grid, Cell, ClosingCTA, Eyebrow, INK, ACCENT , stampOf } from './brand';

/* Pricing follows the business model in the strategy doc: free to start, a fixed-fee plan for
   mid-size buildings, shared savings for large ones, and a free check for small business and home. */

export const TIERS = [
  { eyebrow: 'Any building, any city', name: 'Fine checker', price: 'Free', unit: 'no account needed', for: 'See this period\'s and next period\'s fine under your city\'s law.', items: ['7 cities and their published rules', 'Carbon, energy or score, whichever the city uses', 'Both compliance periods side by side', 'Chicago building search included'], cta: ['Check a building', '/check'] },
  { eyebrow: 'Property managers and owners', name: 'Portfolio', price: '$1,800', unit: 'per building per year, 10-building minimum', for: 'Every building\'s limit, gap, fine and plan in one place, across cities.', items: ['Compliance dashboard across all cities', 'Upgrade planner with cost and payback', 'Board reports and CSV export', 'Deadlines, team tasks and an audit log'], cta: ['Open compliance', '/compliance'], featured: true },
  { eyebrow: 'Filing season', name: 'Filing pack', price: '$900', unit: 'per building per filing', for: 'The numbers and documents your certifying professional needs.', items: ['Emissions or energy worked out from your data', 'Assumptions and sources on every figure', 'Ready for the engineer who signs', 'Shared with your partner engineer'], cta: ['Ask about filing', '/contact'] },
  { eyebrow: 'Upgrades', name: 'Project fee', price: '2%', unit: 'of project value, paid by the contractor or lender', for: 'Owners never pay for introductions to contractors or financing.', items: ['Quotes from licensed contractors', 'Financing options such as PACE', 'Scopes taken from your saved plan', 'Charged only on completed projects'], cta: ['Find contractors', '/contractors'] },
];

const FIRM_PLANS = [
  { name: 'Free', stamp: 'Gift', price: '$0', unit: 'with an account', for: 'Try the intelligence on real buildings in six cities.', items: ['Building explorer, map and filters', '360 building profiles with sources', 'Compare up to 4 buildings', 'Opportunity scores with evidence', 'ROI calculator and checklist'], cta: ['Create free account', '/signup'] },
  { name: 'Professional', stamp: 'ClipboardCheck', price: '$149', was: '$299', unit: 'per month, one user', for: 'Independent consultants and small firms.', items: ['Everything in Free', 'Unlimited portfolios and saved searches', 'Opportunity pipeline with tasks and follow-ups', 'Financial scenarios and sensitivity', 'CSV exports and portfolio reports', 'Civic assistant'], cta: ['Join early access', '/signup'], featured: true },
  { name: 'Team', stamp: 'Users', price: '$399', was: '$799', unit: 'per month, up to 5 users', for: 'ESCOs, retrofit firms and property managers.', items: ['Everything in Professional', 'Shared portfolios and a team task board', 'Assign tasks to teammates', 'Your logo and colors on every report', 'An audit log of team activity', 'Bills and interval data on client buildings'], cta: ['Talk to us', '/contact'] },
  { name: 'Enterprise', stamp: 'Landmark', price: 'From $7,500', was: 'From $15,000', unit: 'per year', for: 'Utilities, lenders, large owners and municipalities.', items: ['Everything in Team', 'Open data API, plus a keyed API for scores', 'Private data integrations', 'Custom scoring and portfolio assessments', 'Google sign-in for your team (SAML SSO on request)'], cta: ['Book a demo', '/contact'] },
];

export const FAQS = [
  ['Which cities does Civic cover?', 'New York (Local Law 97), Washington State (Clean Buildings Performance Standard), Boston (BERDO), Denver (Energize Denver), Washington DC (BEPS), St. Louis (BEPS) and Chicago (benchmarking). Each city\'s limits, fines and deadlines are built in.'],
  ['Who is Civic for?', 'Property management firms and owners with 10 to 200 covered buildings. One manager sees every building\'s limit, gap and fine, across cities, and the plan that closes it.'],
  ['Does Civic file for me?', 'Civic prepares the numbers and documents. Where a city requires a licensed professional to certify a filing, a partner engineer signs it.'],
  ['How accurate is the fine estimate?', 'It uses each city\'s published rules and the energy data you enter. Where a city sets targets building by building (Denver, Washington State, St. Louis, DC), you enter your target from the city notice. It is an estimate, not a filing.'],
  ['What does the upgrade planner assume?', 'Typical savings and planning-level costs for common upgrades, shown on each one. Contractor quotes replace them before you decide.'],
  ['Who pays the contractors?', 'You do, under your own contract, and you keep the equipment. Contractors and lenders pay Civic a 2% fee on completed projects, so owners never pay for introductions.'],
  ['Can I try it without an account?', 'Yes. The fine checker is free, and the compliance dashboard opens with a sample portfolio across seven cities. Sign in to add your own buildings.'],
  ['Is my data private?', 'Energy data you enter stays private to your account (or your team, on a team workspace) and is used only for your buildings.'],
];

export function PricingPage() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <BrandPage>
      <PageHero art="pricing" eyebrow="Pricing" title={<>Priced per building, against the fine.</>} lead="The fine checker is free in every city. Managers pay a yearly fee per building for the compliance platform. Contractors and lenders, never owners, pay a fee on completed projects." />

      <Section>
        <Grid cols={4}>
          {TIERS.map((t) => (
            <Cell key={t.name} {...stampOf(t.name)} dark={!!t.featured} className="flex flex-col min-h-[520px]">
              <Eyebrow light={!!t.featured}>{t.eyebrow}</Eyebrow>
              <p className="font-geist text-2xl mt-4">{t.name}</p>
              <p className="font-geist text-3xl tracking-tight mt-5" style={{ color: t.featured ? '#fff' : INK }}>{t.price}</p>{(t as any).was && <p className={`text-xs mt-1 ${t.featured ? 'text-white/55' : 'text-primary/45'}`}><span className="line-through">{(t as any).was}</span> <span className="font-medium" style={{ color: t.featured ? '#FFB27A' : ACCENT }}>Pilot price</span></p>}
              <p className={`text-xs mt-1 min-h-[16px] ${t.featured ? 'text-white/60' : 'text-primary/50'}`}>{t.unit}</p>
              <p className={`text-sm mt-4 ${t.featured ? 'text-white/75' : 'text-primary/65'}`}>{t.for}</p>
              <ul className="mt-5 space-y-2.5 flex-1">
                {t.items.map((i) => <li key={i} className={`flex gap-2 text-sm ${t.featured ? 'text-white/85' : 'text-primary/75'}`}><Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: t.featured ? '#C9D9B8' : ACCENT }} />{i}</li>)}
              </ul>
              <div className="mt-6">
                <Btn to={t.cta[1]} variant={t.featured ? 'light' : 'primary'}>{t.cta[0]}</Btn>
              </div>
            </Cell>
          ))}
        </Grid>
      </Section>


      <Section id="firms" eyebrow="For firms" title="Plans for consultants, ESCOs and managers" lead="Building owners use Civic free. Firms that prospect, scope and report on many buildings pay a subscription. Early access: every feature below that is live is open with a free account while we set plan limits with our pilot firms. Prices are founding-customer prices.">
        <Grid cols={4}>
          {FIRM_PLANS.map((t, k) => (
            <Cell key={t.name} stamp={t.stamp} label={t.name} tone={k % 2 ? 'green' : 'orange'} dark={!!t.featured} className="flex flex-col min-h-[480px]">
              <p className="font-geist text-2xl">{t.name}</p>
              <p className="font-geist text-3xl tracking-tight mt-4" style={{ color: t.featured ? '#fff' : INK }}>{t.price}</p>{(t as any).was && <p className={`text-xs mt-1 ${t.featured ? 'text-white/55' : 'text-primary/45'}`}><span className="line-through">{(t as any).was}</span> <span className="font-medium" style={{ color: t.featured ? '#FFB27A' : ACCENT }}>Pilot price</span></p>}
              <p className={`text-xs mt-1 ${t.featured ? 'text-white/60' : 'text-primary/50'}`}>{t.unit}</p>
              <p className={`text-sm mt-4 ${t.featured ? 'text-white/75' : 'text-primary/65'}`}>{t.for}</p>
              <ul className="mt-5 space-y-2.5 flex-1">
                {t.items.map((i) => <li key={i} className={`flex gap-2 text-sm ${t.featured ? 'text-white/85' : 'text-primary/75'}`}><Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: t.featured ? '#C9D9B8' : ACCENT }} /><span>{i.replace(' (coming)', '')}{i.endsWith('(coming)') && <span className={`ml-1.5 font-geist-mono text-[10px] uppercase tracking-wider ${t.featured ? 'text-white/50' : 'text-primary/40'}`}>coming</span>}</span></li>)}
              </ul>
              <div className="mt-6"><Btn to={t.cta[1]} variant={t.featured ? 'light' : 'primary'}>{t.cta[0]}</Btn></div>
            </Cell>
          ))}
        </Grid>
        <p className="text-xs text-primary/45 mt-4">Plan limits are being validated with customers and may change before paid plans start. Nobody is charged during early access.</p>
      </Section>

      <Section eyebrow="Against the fine" title="What one building costs next to what it could owe" lead="Examples from the fine checker with typical energy use. Your buildings will differ; check them free.">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-t border-primary/15">
            <thead><tr className="text-primary/50"><th className="py-4 pr-4 font-normal">Building</th><th className="py-4 pr-4 font-normal">Law</th><th className="py-4 pr-4 font-normal">Fine per year, no action</th><th className="py-4 font-normal">Civic per year</th></tr></thead>
            <tbody className="divide-y divide-primary/10 border-y border-primary/15">
              {[['62,000 sq ft co-op, gas heat', 'New York LL97, 2030 limits', 'About $49,500', '$1,800'], ['88,000 sq ft office, steam', 'New York LL97, 2030 limits', 'About $66,700', '$1,800'], ['48,000 sq ft condos', 'Boston BERDO, 2030 limits', 'About $28,300', '$1,800'], ['140,000 sq ft office over target', 'Washington State CBPS', 'Up to $145,000', '$1,800']].map((r) => (
                <tr key={r[0]}><td className="py-4 pr-4 font-medium">{r[0]}</td><td className="py-4 pr-4 text-primary/65">{r[1]}</td><td className="py-4 pr-4" style={{ color: ACCENT }}>{r[2]}</td><td className="py-4 text-primary/65">{r[3]}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-primary/45 mt-4">Fines from each city's published rate: $268 per ton in New York, $234 per ton in Boston, up to $5,000 plus $1 per sq ft a year in Washington State. See <Link to="/cities" className="underline">every city's rules</Link>.</p>
      </Section>

      <Section eyebrow="How Civic gets paid" title="Three ways, no hidden fees">
        <Grid cols={3}>
          {[['Managers and owners', 'A yearly subscription per building for the compliance platform, and a filing pack in filing season if you want one.'], ['Contractors and lenders', 'A 2% fee on completed projects that come through a Civic plan. Owners never pay for introductions.'], ['Partner engineers', 'Licensed professionals certify filings where a city requires it. They set their own fee; Civic prepares the work.']].map(([t, d]) => (
            <Cell key={t} {...stampOf(t)}><p className="font-geist text-xl">{t}</p><p className="text-sm text-primary/65 mt-3 leading-relaxed">{d}</p></Cell>
          ))}
        </Grid>
        <p className="text-xs text-primary/45 mt-4">Prices are starting points for our first firms and may change. Annual contracts are paid up front; discounts start above 50 buildings.</p>
      </Section>

      <Section eyebrow="How we set these prices" title="Priced against the fine, not other software" lead="A building that is 100 tons over New York's cap owes $26,800 a year. A plan that closes the gap pays for a year of Civic many times over.">
        <Grid cols={3}>
          {([
            ['$1,800 per building per year', 'One building over its limit by a small margin can owe more than this in a single year. The price covers the dashboard, plans, reports and deadlines.', 'https://www.environmentenergyleader.com/articles/45382-nyc-local-law-97-2030-limits-make-retrofit-timing-urgent', 'Environment+Energy Leader, LL97 2030 limits'],
            ['$900 per filing pack', 'Filings in New York are certified by a registered design professional. Civic prepares the numbers so their hours go down.', 'https://nyc.gov/ll97', 'NYC Buildings, LL97'],
            ['2% project fee', 'New York\'s 2030 period alone needs $12 to 15 billion of upgrades across 15,000 buildings. Contractors pay for qualified, scoped work.', 'https://www.yardi.com/blog/building-managers-respond/', 'Yardi, Building managers respond'],
          ] as [string, string, string, string][]).map(([t, d, u, src]) => (
            <Cell key={t}><p className="font-geist text-xl">{t}</p><p className="text-sm text-primary/65 mt-3 leading-relaxed">{d}</p><a href={u} target="_blank" rel="noopener noreferrer" className="inline-block text-xs text-primary/45 underline mt-4">Source: {src}</a></Cell>
          ))}
        </Grid>
      </Section>

      <Section eyebrow="Questions" title="Pricing questions">
        <div className="border-t border-primary/15 divide-y divide-primary/10">
          {FAQS.map(([q, a], i) => (
            <div key={q}>
              <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="w-full flex items-center justify-between gap-4 py-5 text-left">
                <span className="font-geist text-lg">{q}</span><ChevronDown className={`w-5 h-5 shrink-0 transition-transform ${open === i ? 'rotate-180' : ''}`} />
              </button>
              {open === i && <p className="pb-5 text-primary/65 max-w-3xl leading-relaxed">{a}</p>}
            </div>
          ))}
        </div>
      </Section>
      <ClosingCTA />
    </BrandPage>
  );
}

export default PricingPage;
