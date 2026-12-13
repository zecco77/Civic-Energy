import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown } from '../icons';
import { BrandPage, PageHero, Section, Btn, Grid, Cell, ClosingCTA, Eyebrow, INK, ACCENT , stampOf } from './brand';

/* Pricing follows the business model in the strategy doc: free to start, a fixed-fee plan for
   mid-size buildings, shared savings for large ones, and a free check for small business and home. */

export const TIERS = [
  { eyebrow: 'Every building', name: 'Full insights', price: 'Free', unit: 'with a free account', for: "Any of the 3,852 benchmarked Chicago buildings, or yours from its bills.", items: ['Yearly spend, likely waste and how it compares', 'Every fix ranked by payback, with its rebate', 'Licensed contractors for each fix', 'Bill tracking against your baseline'], cta: ['Find my building', '/search'] },
  { eyebrow: 'One building, reviewed', name: 'Building report', price: '$149', was: '$299', unit: 'one time, per building', for: 'For your board, lender, tenants or insurer.', items: ['Checked by a Civic analyst', 'Your bills folded in, if you share them', 'Each fix with cost, payback and rebate', 'A PDF with every source cited'], cta: ['Order the report', '/payment'] },
  { eyebrow: 'Mid-size buildings', name: 'Plan and baseline', price: '$1,500 to $4,000', was: '$2,500 to $7,500', unit: 'one time, by building size', for: 'Owners who want to manage the work themselves.', items: ['ComEd, Peoples Gas and C-PACE stacked', 'A scope for each fix, ready for quotes', 'A baseline from 12 months of your bills', 'Quote requests to licensed contractors'], cta: ['Ask for a plan', '/contact'] },
  { eyebrow: 'Large buildings', name: 'Shared savings', price: '10%', was: '15%', unit: 'of verified savings, for 36 months', for: 'Buildings spending more than about $500,000 a year on energy.', items: ['$0 upfront from you', 'Everything in the plan, delivered for you', 'Weather-adjusted baseline agreed before any work', 'Billed only on savings that show up on the bill, with a yearly cap'], cta: ['Sign with Civic', '/agreement'], featured: true },
];

const FIRM_PLANS = [
  { name: 'Free', stamp: 'Gift', price: '$0', unit: 'with an account', for: 'Try the intelligence on real Chicago buildings.', items: ['Building explorer, map and filters', '360 building profiles with sources', 'Compare up to 4 buildings', 'Opportunity scores with evidence', 'ROI calculator and checklist'], cta: ['Create free account', '/signup'] },
  { name: 'Professional', stamp: 'ClipboardCheck', price: '$149', was: '$299', unit: 'per month, one user', for: 'Independent consultants and small firms.', items: ['Everything in Free', 'Unlimited portfolios and saved searches', 'Opportunity pipeline with tasks and follow-ups', 'Financial scenarios and sensitivity', 'CSV exports and portfolio reports', 'Civic assistant'], cta: ['Join early access', '/signup'], featured: true },
  { name: 'Team', stamp: 'Users', price: '$399', was: '$799', unit: 'per month, up to 5 users', for: 'ESCOs, retrofit firms and property managers.', items: ['Everything in Professional', 'Shared portfolios and a team task board', 'Assign tasks to teammates', 'Your logo and colors on every report', 'An audit log of team activity', 'Bills and interval data on client buildings'], cta: ['Talk to us', '/contact'] },
  { name: 'Enterprise', stamp: 'Landmark', price: 'From $7,500', was: 'From $15,000', unit: 'per year', for: 'Utilities, lenders, large owners and municipalities.', items: ['Everything in Team', 'Open data API, plus a keyed API for scores', 'Private data integrations', 'Custom scoring and portfolio assessments', 'Google sign-in for your team (SAML SSO on request)'], cta: ['Book a demo', '/contact'] },
];

export const FAQS = [
  ['Is Civic for owners or for firms?', "Both, with different prices. Owners use the dashboard free and pay only for the $149 report, a plan, or from verified savings. Consultants, ESCOs and managers who work many buildings use the explorer, portfolios, pipeline and reports, which will be paid plans for firms. During early access those are open with a free account."],
  ['If the data is public, what am I paying for?', "Not the raw data. Civic joins each building's records across years and sources under one ID, checks them, scores the opportunity with the evidence shown, models the money, flags changes, and keeps your portfolios, pipeline and reports in one place. Bills and interval data you add make it specific to your buildings."],
  ['What do I get free, and what is the $299 report?', "Everything on the dashboard is free with an account: the loss, the comparison, the ranked plan, contractors and bill tracking. A free account also prints a data sheet for any building. The $149 report is reviewed: a Civic analyst checks the numbers, folds in your bills if you share them, and signs off a PDF you can hand to a board, lender, tenant or insurer."],
  ['How are the estimates made?', "From the energy your building reported to the City of Chicago, priced at typical ComEd and Peoples Gas rates, then compared with every Chicago building of the same type. Bills or utility data replace the estimates with your real numbers. The Methodology page has the details."],
  ['What if my building is not in the city data?', "Only buildings over 50,000 sq ft must report, so most smaller buildings are not in it. Upload 12 months of bills, or use the free bills check for small business and home, and Civic works the same way."],
  ['How does shared savings work?', "We agree a weather-adjusted baseline in writing before any work starts. After the upgrades, each month is compared with that baseline. You pay 10% of the verified savings during the pilot (15% after) for 36 months, with a yearly cap. If there are no savings, there is no fee."],
  ['Who pays the contractors?', "You do, under your own contract with each contractor, and you keep the equipment. Civic is not a party to the install contract. Contractor partners pay Civic a referral fee on completed jobs, so owners never pay for introductions."],
  ['Do you replace the free utility programs?', "No. ComEd and Peoples Gas assessments and rebates are part of every plan. Civic handles what they leave to you: stacking both utilities, finding contractors, and tracking the savings afterwards."],
  ['Is my data private?', "The first report uses public city data. Bills and utility data you share stay private to your account and are used only for your building."],
];

export function PricingPage() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <BrandPage>
      <PageHero art="pricing" eyebrow="Pricing" title={<>Free to start. Paid from results.</>} lead="Pilot prices for our first Chicago buildings and firms, held for 12 months. Every building gets full insights free. A $149 report puts them on paper for one building. Mid-size buildings can buy a plan and run it themselves. Large buildings pay only from savings that show up on the bill." />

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

      <Section eyebrow="Which one fits" title="Pick by what your building spends on energy" lead="Shared savings only makes sense when the savings are large enough to share. Smaller buildings get more from a plan or the free programs.">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-t border-primary/15">
            <thead><tr className="text-primary/50"><th className="py-4 pr-4 font-normal">Yearly energy spend</th><th className="py-4 pr-4 font-normal">Typical building</th><th className="py-4 pr-4 font-normal">Best fit</th><th className="py-4 font-normal">You pay</th></tr></thead>
            <tbody className="divide-y divide-primary/10 border-y border-primary/15">
              {[['Any size', 'Any building, to see where it stands', 'Full insights, then the report if you need it on paper', 'Free, or $149 for the report'], ['Over $500,000', 'Office towers, hotels, large multifamily', 'Shared savings', '10% of verified savings for 36 months'], ['$100,000 to $500,000', 'Mid-size multifamily, schools, offices', 'Plan and baseline', '$2,500 to $7,500 once'], ['Under $30,000', 'Shops, restaurants, homes, two-flats', 'Full insights from your bills', 'Free. Contractors pay referral fees on completed jobs']].map((r) => (
                <tr key={r[0]}><td className="py-4 pr-4 font-medium">{r[0]}</td><td className="py-4 pr-4 text-primary/65">{r[1]}</td><td className="py-4 pr-4">{r[2]}</td><td className="py-4 text-primary/65">{r[3]}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-primary/45 mt-4">The median benchmarked Chicago building spends about $169,000 a year on energy. Not sure? Your building's free insights show its estimate.</p>
      </Section>

      <Section eyebrow="How Civic gets paid" title="One partner, three agreements, no hidden fees">
        <Grid cols={3}>
          {[['You and Civic', 'A shared-savings agreement or a fixed-fee plan. It sets the baseline, how savings are measured, the payment schedule and a cap.'], ['Civic and each contractor', 'A partner agreement: active City of Chicago license, insurance, response times, clear pricing, and a referral fee to Civic on completed jobs.'], ['You and the contractor', 'The normal install contract and permit. You own the equipment. Civic is not a party, so the work stays between you and a licensed pro.']].map(([t, d]) => (
            <Cell key={t} {...stampOf(t)}><p className="font-geist text-xl">{t}</p><p className="text-sm text-primary/65 mt-3 leading-relaxed">{d}</p></Cell>
          ))}
        </Grid>
        <p className="text-xs text-primary/45 mt-4">Agreement templates are on the <Link to="/agreement" className="underline">agreement page</Link>. Have an Illinois attorney review any agreement before you sign.</p>
      </Section>

      <Section eyebrow="How we set these prices" title="Priced against what owners pay today" lead="Each owner price sits below the service it replaces, because Civic starts from the City record and your bills instead of a site visit, and you keep control of the work.">
        <Grid cols={3}>
          {([
            ['Reviewed report, $299 ($149 pilot)', 'A desk review by a Civic analyst, with your bills if you share them. An ASHRAE Level 1 walk-through audit typically runs $1,500 to $5,000 for a smaller building.', 'https://envigilance.com/energy-monitoring/ashrae-energy-audit/', 'Envigilance, ASHRAE audit guide'],
            ['Plan and baseline, about $0.05 per sq ft ($1,500 to $4,000 pilot)', 'A scope for each fix, the rebates and a 12-month baseline. A Level 2 audit, the usual next step, typically costs $0.10 to $0.30 per sq ft.', 'https://safetyculture.com/audits/building-energy-audit', 'SafetyCulture, building energy audits'],
            ['Shared savings, 15% (10% pilot)', 'In a classic shared-savings contract the energy company pays for the project and keeps most of the savings. With Civic you fund the work and own the equipment, so Civic takes a smaller share.', 'https://energy.hawaii.gov/wp-content/uploads/2012/06/Pros-and-Cons-of-guaranteed-vs.-shared-energy-savings-2013.pdf', 'Hawaii State Energy Office'],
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
