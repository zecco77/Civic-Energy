import { Link } from 'react-router-dom';
import { BrandPage, PageHero, Section, Btn, Grid, Cell, ClosingCTA, Eyebrow , stampOf } from './brand';

/* About: the positioning and the competitive picture from the strategy doc. */

const WHY_NOW = [
  ['Big buildings must report, not fix', 'Chicago buildings over 50,000 sq ft must report their energy use every year, but the ordinance requires no improvement.', 'https://chicago.gov/city/en/depts/bacp/supp_info/energybenchmakingordinance.html', 'City of Chicago'],
  ['A small share of buildings, a big share of energy', 'Covered buildings are under 1% of Chicago buildings but use about 20% of all building energy.', 'https://catalog-beta.data.gov/dataset/chicago-energy-benchmarking', 'data.gov'],
  ['The ratings are public', 'Benchmarked buildings get a Chicago Energy Rating, so a poor score is visible to tenants and buyers.', 'https://chicago.gov/city/en/progs/env/ChicagoEnergyRating.html', 'City of Chicago'],
  ['Local money matters more', 'The federal 179D deduction ends for projects starting after June 30, 2026, and the 25C home credit ended after 2025. Utility rebates and C-PACE now carry most of the cost.', 'https://www.irs.gov/newsroom/faqs-for-modification-of-sections-25c-25d-25e-30c-30d-45l-45w-and-179d-under-public-law-119-21-139-stat-72-july-4-2025-commonly-known-as-the-one-big-beautiful-bill-act-obbb', 'IRS'],
];

const ALTERNATIVES = [
  ['ComEd and Peoples Gas programs', 'Free assessments and rebates', 'One assessment, then you manage contractors and paperwork alone. Each covers one utility.', 'We route you into them, stack both, and handle the follow-through.'],
  ['ENERGY STAR and benchmarking consultants', 'Compliance filings and a score', 'A score, no plan to improve it.', 'We turn the same data into a costed plan.'],
  ['ESG and analytics software', 'Portfolio dashboards and reports', 'Built for national portfolios. Reports, does not fix.', 'We fix single buildings and mid-size portfolios.'],
  ['Efficiency-as-a-service companies', 'Fund and install upgrades, paid from savings', 'National, capital-heavy, and they own the equipment.', 'You keep the equipment. Local contractors do the work.'],
  ['Large energy service companies', 'Big performance contracts', 'Long sales cycles and large minimum projects.', 'We work below their minimum size.'],
  ['Chicago nonprofits such as Elevate', 'Free help for homes, multifamily and nonprofits', 'Program rules and eligibility limits.', 'We refer eligible owners. We never compete with free help.'],
];

export function AboutPage() {
  return (
    <BrandPage>
      <PageHero art="about" eyebrow="About Civic Energy" title={<>The one place a Chicago building goes from waste to verified savings</>} lead="For Chicago building owners who know they are wasting energy but do not know what to fix first, Civic turns the city's own data into a ranked plan, connects each fix to a licensed local contractor, and gets paid only when savings show up on the utility bill.">
        <Btn to="/search">Find my building</Btn>
        <Btn to="/team" variant="ghost">Meet the team</Btn>
      </PageHero>

      <Section eyebrow="What we promise" title="Three things, on every page">
        <Grid cols={3}>
          {[['Free to start', "Your building's loss report from public data, in seconds."], ['Every rebate stacked', 'ComEd, Peoples Gas and C-PACE in one plan.'], ['No savings, no fee', 'Shared-savings fees come only from verified results.']].map(([t, d]) => (
            <Cell key={t} {...stampOf(t)} className="min-h-[180px]"><p className="font-geist text-2xl">{t}</p><p className="text-sm text-primary/65 mt-3">{d}</p></Cell>
          ))}
        </Grid>
      </Section>

      <Section eyebrow="Why Chicago, why now" title="The city measures energy. Nobody owns fixing it." lead="Chicago gives every large building a public energy record and no requirement to improve it. That gap between data and action is where Civic works.">
        <Grid cols={2}>
          {WHY_NOW.map(([t, d, href, src]) => (
            <Cell key={t} {...stampOf(t)} className="min-h-[200px]"><p className="font-geist text-xl">{t}</p><p className="text-sm text-primary/65 mt-3 leading-relaxed">{d}</p><a href={href} target="_blank" rel="noopener noreferrer" className="inline-block text-xs text-primary/50 underline mt-4">Source: {src}</a></Cell>
          ))}
        </Grid>
      </Section>

      <Section eyebrow="How we are different" title="Everyone else covers one step" lead="Utilities diagnose, software reports, contractors install, and nobody is accountable for the result. We partner with the ones we cannot beat and do the rest ourselves.">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-t border-primary/15 min-w-[760px]">
            <thead><tr className="text-primary/50"><th className="py-4 pr-4 font-normal">Alternative</th><th className="py-4 pr-4 font-normal">What it does</th><th className="py-4 pr-4 font-normal">Where it stops</th><th className="py-4 font-normal">What Civic does</th></tr></thead>
            <tbody className="divide-y divide-primary/10 border-y border-primary/15">
              {ALTERNATIVES.map((r) => <tr key={r[0]}><td className="py-4 pr-4 font-medium">{r[0]}</td><td className="py-4 pr-4 text-primary/65">{r[1]}</td><td className="py-4 pr-4 text-primary/65">{r[2]}</td><td className="py-4">{r[3]}</td></tr>)}
            </tbody>
          </table>
        </div>
      </Section>

      <Section eyebrow="How we work" title="Trust is the product">
        <Grid cols={4}>
          {[['Estimates are labelled', 'Every number says where it comes from and how sure it is.'], ['Licenses are checked', 'Every contractor partner is verified in the City of Chicago lookup.'], ['No invented ratings', 'We show no reviews or scores we have not verified.'], ['Free help first', 'If a free program can do the job, we send you there.']].map(([t, d]) => (
            <Cell key={t} {...stampOf(t)} className="min-h-[180px]"><p className="font-geist text-lg">{t}</p><p className="text-sm text-primary/65 mt-3">{d}</p></Cell>
          ))}
        </Grid>
        <p className="text-sm text-primary/60 mt-6">Civic is a Chicago company founded in 2026 by <Link to="/team" className="underline">Zalak Patel, Arushi Malhotra and Sameed Iqbal</Link>.</p>
      </Section>
      <ClosingCTA />
    </BrandPage>
  );
}

export default AboutPage;
