import { Link } from 'react-router-dom';
import { BrandPage, PageHero, Section, Grid, Cell, ClosingCTA, Eyebrow , stampOf } from './brand';

/* How the numbers on a building page are made, in plain words. Matches services/financials.ts. */

export function MethodologyPage() {
  return (
    <BrandPage>
      <PageHero art="methodology" eyebrow="Methodology" title={<>How we estimate what a building is losing</>} lead="Every number on a building page starts from what the building reported to its city. Here is exactly how we turn that into dollars, and how real bills replace our estimates." />

      <Section eyebrow="Step by step" title="From reported energy to dollars">
        <Grid cols={2}>
          {[
            ['1. Start with reported use', "Electricity, natural gas, oil and steam the building reported for its latest year in its city's benchmarking data (Chicago, New York, Boston, Seattle, Denver or DC). If only total energy per square foot is available, we assume 60% electricity and 40% gas, typical for Chicago commercial buildings."],
            ['2. Price it', 'Electricity at the state\'s average commercial price from the EIA (for example about $0.19 per kWh in New York and $0.095 in Chicago) and gas at a typical commercial rate for the city. Your bills replace these with your real rates.'],
            ['3. Estimate the waste', 'An ENERGY STAR score of 75 is the efficiency target. The further below 75 a building scores, the larger the share of its spend we count as waste, up to 50%. Without a score, we compare its energy per square foot with a typical building of its type.'],
            ['4. Keep it realistic', 'We assume about 80% of that waste can be recovered with standard fixes, and show every figure as a range.'],
            ['5. Split it by cause', 'Waste is shared across heating and cooling, air leaks, lighting, peak-demand charges and equipment left on. Recent permits for a type of work lower that share.'],
            ['6. Compare with peers', 'Energy per square foot against every building of the same type in the same city, so you can see where yours stands.'],
          ].map(([t, d]) => <Cell key={t} {...stampOf(t)} className="min-h-[190px]"><p className="font-geist text-xl">{t}</p><p className="text-sm text-primary/65 mt-3 leading-relaxed">{d}</p></Cell>)}
        </Grid>
      </Section>


      <Section id="scoring" eyebrow="Opportunity score" title="How the 0 to 100 score is built" lead="The score ranks buildings worth a closer look. It adds five public signals, and every building page shows the points and the evidence for each. A high score is a reason to investigate, never proof that a retrofit will pay: poor performance can come from how a building is used, not from what can be fixed.">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-t border-primary/15 min-w-[640px]">
            <thead><tr className="text-primary/50"><th className="py-4 pr-4 font-normal">Signal</th><th className="py-4 pr-4 font-normal">Points</th><th className="py-4 font-normal">How it is scored</th></tr></thead>
            <tbody className="divide-y divide-primary/10 border-y border-primary/15">
              {[['Performance gap vs peers', '0 to 35', 'Energy per sq ft (weather-normalized where the city publishes it) against every building of the same type in the same city (at least 10 with data, otherwise all buildings). Points start above the 40th percentile and max out at the worst.'], ['Scale of energy spend', '0 to 20', 'Floor area on a log scale from 50,000 to 1.5M sq ft. Bigger spend means more dollars per fix.'], ['Recent trend', '0 to 15', 'Least-squares slope of energy per sq ft over the last five reported years. Rising use scores points. 2020 and 2021 may reflect lower occupancy.'], ['ENERGY STAR score', '0 to 15', 'Points below a score of 60. No points, and lower confidence, when no score is reported.'], ['Building age', '0 to 15', 'Before 1950: 15. 1950 to 1979: 11. 1980 to 1999: 6. Later: 2. Permits are checked on the building page before any assumption.']].map((r) => (
                <tr key={r[0]}><td className="py-4 pr-4 font-medium">{r[0]}</td><td className="py-4 pr-4 tabular-nums">{r[1]}</td><td className="py-4 text-primary/65">{r[2]}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-primary/60 mt-6">Bands: 60 and above High, 40 to 59 Medium, below 40 Low. Confidence is High when a building has three or more reported years, a peer group of 30 or more, weather-normalized data and an ENERGY STAR score, and drops as those are missing. Every building also gets a data completeness check of nine fields.</p>
        <p className="text-sm text-primary/60 mt-3">Financial scenarios use the reported fuel split at editable rates, a savings share that closes the gap to the peer median (between 8% and 30%), a cost of about $0.25 per sq ft for each point of savings (deeper savings cost more), incentive share and discount rate. They show payback, NPV, ROI and a sensitivity grid, and are labeled modeled everywhere.</p>
      </Section>

      <Section eyebrow="Plans" title="How fixes are ranked" lead="Each fix gets a yearly saving, a cost estimate after typical utility incentives, and a payback. Fixes are ordered by payback, fastest first. Costs are Civic estimates, not contractor quotes: your plan gets real quotes from licensed contractors before anything is signed." />

      <Section eyebrow="Confidence" title="How sure is each number?">
        <Grid cols={3}>
          {[['High', '12 months of bills or the utility\'s Green Button data, plus an ENERGY STAR score.'], ['Medium', "The city's benchmarking data alone. Good for a first look, not for a contract."], ['Low', 'Little reported data. A questionnaire gives a rough first estimate.']].map(([l, d]) => (
            <Cell key={l} {...stampOf(l)} className="min-h-[160px]"><Eyebrow>{l} confidence</Eyebrow><p className="text-sm text-primary/70 mt-4">{d}</p></Cell>
          ))}
        </Grid>
        <p className="text-xs text-primary/45 mt-4">Shared-savings agreements are signed only on a High-confidence baseline.</p>
      </Section>

      <Section eyebrow="Verification" title="How savings are proven" lead="Before work starts, we agree a baseline from 12 months of bills. After the work, each month is compared with the same month before it, adjusted for weather with heating and cooling degree days, following the IPMVP measurement method. Fees under a shared-savings agreement are billed only on that measured difference.">
        <p className="text-sm text-primary/60">Three kinds of numbers are kept apart everywhere: <b className="font-medium">modeled</b> by Civic, <b className="font-medium">customer-reported</b> from bills you share, and <b className="font-medium">verified</b> against a signed baseline. See <Link to="/data-sources" className="underline">where the data comes from</Link> and the <Link to="/accuracy" className="underline">accuracy disclaimer</Link>.</p>
      </Section>
      <ClosingCTA />
    </BrandPage>
  );
}

export default MethodologyPage;
