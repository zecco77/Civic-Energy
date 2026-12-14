import { Link } from 'react-router-dom';
import { BrandPage, PageHero, Section, Btn, Grid, Cell, ClosingCTA, Eyebrow , stampOf } from './brand';

/* About: the positioning and the competitive picture from the strategy doc. */

const WHY_NOW = [
  ['Cities now fine buildings', 'New York charges $268 for every ton of CO2e over a building\'s limit, every year. Boston charges $234 a ton. DC can charge up to $10 per sq ft.', 'https://www.environmentenergyleader.com/articles/45382-nyc-local-law-97-2030-limits-make-retrofit-timing-urgent', 'Environment+Energy Leader'],
  ['2030 is the cliff', 'Only 43% of New York\'s covered buildings already meet the 2030 limits. Owners have about three years to plan, finance and build.', 'https://www.environmentenergyleader.com/articles/45382-nyc-local-law-97-2030-limits-make-retrofit-timing-urgent', 'Environment+Energy Leader'],
  ['Deadlines arrive together', 'In Washington State, 3,659 mid-size buildings face one compliance date in June 2027. Denver\'s targets land in 2028 and 2032.', 'https://www.environmentenergyleader.com/articles/45534-washington-clean-buildings-2027-conditional-compliance-deadline', 'Environment+Energy Leader'],
  ['Local money matters more', 'The federal 179D deduction ends for projects starting after June 30, 2026, and the 25C home credit ended after 2025. Utility rebates and PACE now carry most of the cost.', 'https://www.irs.gov/newsroom/faqs-for-modification-of-sections-25c-25d-25e-30c-30d-45l-45w-and-179d-under-public-law-119-21-139-stat-72-july-4-2025-commonly-known-as-the-one-big-beautiful-bill-act-obbb', 'IRS'],
];

const ALTERNATIVES = [
  ['Utility efficiency programs', 'Free assessments and rebates', 'One assessment, then you manage contractors and paperwork alone. Each covers one utility.', 'We route you into them, stack electric and gas, and handle the follow-through.'],
  ['Compliance consultants', 'Filings building by building', 'Billed by the hour, once a year, one building at a time.', 'Every building, every city, always current, with the plan that closes the gap.'],
  ['ESG and analytics software', 'Portfolio dashboards and reports', 'Built for national portfolios. Reports, does not fix.', 'We fix single buildings and mid-size portfolios.'],
  ['Efficiency-as-a-service companies', 'Fund and install upgrades, paid from savings', 'National, capital-heavy, and they own the equipment.', 'You keep the equipment. Local contractors do the work.'],
  ['Large energy service companies', 'Big performance contracts', 'Long sales cycles and large minimum projects.', 'We work below their minimum size.'],
  ['Local nonprofits such as Elevate in Chicago', 'Free help for homes, multifamily and nonprofits', 'Program rules and eligibility limits.', 'We refer eligible owners. We never compete with free help.'],
];

export function AboutPage() {
  return (
    <BrandPage>
      <PageHero art="about" eyebrow="About Civic Energy" title={<>The one place a building goes from its city's limit to a plan that meets it</>} lead="For property managers and owners in cities that fine buildings for energy and carbon. Civic knows each city's limits and deadlines, prices every building's fine, and builds the plan that closes the gap, with licensed local contractors for each fix.">
        <Btn to="/check">Check a building</Btn>
        <Btn to="/team" variant="ghost">Meet the team</Btn>
      </PageHero>

      <Section eyebrow="What we promise" title="Three things, on every page">
        <Grid cols={3}>
          {[['Free to start', "Your building's fine and loss from public data, in seconds."], ['Seven laws, one place', 'New York, Washington State, Boston, Denver, DC, St. Louis and Chicago.'], ['Owners never pay for intros', 'Contractors and lenders pay a fee on completed projects.']].map(([t, d]) => (
            <Cell key={t} {...stampOf(t)} className="min-h-[180px]"><p className="font-geist text-2xl">{t}</p><p className="text-sm text-primary/65 mt-3">{d}</p></Cell>
          ))}
        </Grid>
      </Section>

      <Section eyebrow="Why now" title="Cities set the limits. Nobody owns meeting them." lead="Seven cities and states now measure building energy or carbon, and most of them fine buildings that miss. That gap between a law and a funded plan is where Civic works.">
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
          {[['Estimates are labelled', 'Every number says where it comes from and how sure it is.'], ['Licenses are checked', 'Every contractor partner is verified in the state or city license lookup.'], ['No invented ratings', 'We show no reviews or scores we have not verified.'], ['Free help first', 'If a free program can do the job, we send you there.']].map(([t, d]) => (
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
