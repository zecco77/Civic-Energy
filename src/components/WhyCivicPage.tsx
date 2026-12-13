import { Link } from 'react-router-dom';
import { BrandPage, PageHero, Section, Grid, Cell, ClosingCTA, Eyebrow, Btn, INK } from './brand';

/* The answer to "if the data is public, why Civic?". Facts about other tools come from their
   own public pages (checked December 2026). Where Civic fits is our interpretation, and says so. */

const FREE: [string, string, string, string][] = [
  ['ENERGY STAR Portfolio Manager', 'EPA', 'The free tool owners use to track energy, water and emissions and to report to the City of Chicago. It has a free web services API. EPA describes the ENERGY STAR score as a screening tool that does not by itself explain why a building performs as it does.', 'Civic reads what owners report through it, and adds the why, the money and the next step. We build on it, not against it.'],
  ['DOE Building Performance Database', 'Department of Energy, Berkeley Lab', 'A large, anonymized national database of measured building energy use, for peer comparisons, with an API available on request.', 'Civic works on named, local buildings: one Chicago address, its City history, permits and parcel, in a workflow.'],
  ['DOE SEED Platform', 'Department of Energy, open source', 'A free, open-source platform that public agencies and other organizations use to combine, clean and manage building data from many sources, often for benchmarking programs.', 'SEED is infrastructure for running a program. Civic is a commercial tool for finding and winning projects.'],
  ['BETTER', 'Berkeley Lab', 'A free tool that uses 12 months of a building\'s energy use and costs to benchmark it, estimate savings and recommend efficiency measures without a site visit.', 'BETTER starts once you have a building\'s bills. Civic helps you decide which buildings to get bills from, then keeps the work moving.'],
  ['Electrify Chicago', 'Volunteers', 'A free site that maps the emissions of Chicago\'s benchmarked buildings from the same City data, to raise awareness about electrification.', 'Same public data, different job. It shows who pollutes; Civic shows which buildings are worth fixing and helps get them fixed.'],
];

const PAID: [string, string, string][] = [
  ['Arcadia', 'Utility data infrastructure: an API for bills, meters, interval data and tariffs across many utilities.', 'A possible data supplier for private bills and interval data, not a competitor for building opportunity work.'],
  ['Deepki', 'An ESG data and reporting platform for real estate owners and investors, with large European customers.', 'Built for portfolio-wide ESG reporting. Civic is narrower: finding, sizing and verifying projects, starting in one city.'],
  ['Gridium', 'Energy analytics for building operators, built from each building\'s utility and interval data.', 'Serves buildings already signed up. Civic starts before that, with buildings you do not yet work on.'],
];

const MOATS: [string, 'Live' | 'Building' | 'Ambition', string][] = [
  ['One identity per building', 'Live', 'Every year of a building\'s City record joined under one Civic ID, matched to permits and parcel. Raw data arrives as separate yearly rows.'],
  ['Transparent opportunity scoring', 'Live', 'Five public signals with the evidence shown, confidence levels and a completeness check, weighted by customer type.'],
  ['Financial decision support', 'Live', 'Payback, NPV, ROI and sensitivity with every assumption editable and every estimate labeled modeled.'],
  ['Workflow customers live in', 'Live', 'Portfolios, saved searches, a pipeline with notes and tasks, and cited reports. Switching means rebuilding that history.'],
  ['Permissioned private data', 'Building', 'Bills read automatically today. Utility interval data and Portfolio Manager sharing come next. Each building with private data is more accurate here than anywhere public.'],
  ['Monitoring', 'Building', 'Alerts from each City release today. Live permit and ownership change alerts are next.'],
  ['Contractor and partner network', 'Building', 'Licensed contractors matched by trade, paid on completed jobs.'],
  ['Verified outcomes', 'Ambition', 'Before-and-after results from real projects, measured against signed, weather-adjusted baselines. Over time: which fixes actually paid, in which buildings. Nobody can download that.'],
];

export function WhyCivicPage() {
  return (
    <BrandPage>
      <PageHero art="data" eyebrow="Why Civic" title={<>The data is public. The decision is not.</>} lead="Anyone can download Chicago's benchmarking data. Turning it into a short list of buildings worth fixing, a number an owner trusts, and a project that gets done and verified is the hard part. That is what Civic sells." />

      <Section eyebrow="The short answer" title="What you pay for is not the data">
        <Grid cols={4}>
          {[['Joined', 'Ten years of yearly rows become one building, with permits and parcel attached.', 'Layers'], ['Explained', 'Every score shows its evidence, confidence and what is missing.', 'Search'], ['Priced', 'Spend, savings, payback and NPV, with assumptions you can change.', 'Calculator'], ['Carried through', 'Portfolio, pipeline, contractors and verified savings in one place.', 'BadgeCheck']].map(([t, d, st], k) => (
            <Cell key={t} stamp={st} label={t} tone={k % 2 ? 'green' : 'orange'} className="min-h-[240px]"><p className="font-geist text-xl">{t}</p><p className="text-sm text-primary/65 mt-3 leading-relaxed">{d}</p></Cell>
          ))}
        </Grid>
      </Section>

      <Section eyebrow="Free public tools" title="What already exists, and where Civic fits" lead="These are good tools, most of them free and government-built. Civic does not claim their capabilities. Descriptions come from each tool's own public pages; the right-hand column is our view.">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-t border-primary/15 min-w-[860px]">
            <thead><tr className="text-primary/50"><th className="py-4 pr-4 font-normal w-48">Tool</th><th className="py-4 pr-4 font-normal">What it is</th><th className="py-4 font-normal">Where Civic fits (our view)</th></tr></thead>
            <tbody className="divide-y divide-primary/10 border-y border-primary/15">
              {FREE.map(([n, by, d, c]) => <tr key={n}><td className="py-4 pr-4 align-top"><p className="font-medium">{n}</p><p className="text-xs text-primary/50">{by}</p></td><td className="py-4 pr-4 text-primary/65 align-top">{d}</td><td className="py-4 align-top">{c}</td></tr>)}
            </tbody>
          </table>
        </div>
      </Section>

      <Section eyebrow="Commercial platforms" title="Adjacent companies">
        <Grid cols={3}>
          {PAID.map(([n, d, c]) => <Cell key={n} className="min-h-[240px]"><p className="font-geist text-xl">{n}</p><p className="text-sm text-primary/65 mt-3 leading-relaxed">{d}</p><p className="font-geist-mono text-[10px] uppercase tracking-widest text-primary/40 mt-5">Our view</p><p className="text-sm mt-1">{c}</p></Cell>)}
        </Grid>
      </Section>

      <Section eyebrow="Defensibility" title="What gets harder to copy over time" lead="Honest status for each. Live means you can use it on this site today.">
        <div className="border-t border-primary/15 divide-y divide-primary/10">
          {MOATS.map(([t, s, d]) => (
            <div key={t} className="grid md:grid-cols-[260px_120px_1fr] gap-3 py-5 items-start">
              <p className="font-geist text-lg">{t}</p>
              <span className="w-fit rounded-full px-3 py-1 font-geist-mono text-[10px] uppercase tracking-[0.14em]" style={s === 'Live' ? { background: INK, color: '#fff' } : s === 'Building' ? { background: '#FFF1E3', color: '#A34B00' } : { background: 'rgba(8,46,41,.06)', color: INK }}>{s}</span>
              <p className="text-sm text-primary/65 leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-primary/60 mt-8 max-w-3xl">The public layer is a free entry point, and anyone could copy it. The business is in the private data customers add, the work they track here, and the verified outcomes that build up from completed projects.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Btn to="/explorer">Try the explorer</Btn><Btn to="/methodology" variant="ghost">How scoring works</Btn></div>
      </Section>
      <ClosingCTA />
    </BrandPage>
  );
}

export default WhyCivicPage;
