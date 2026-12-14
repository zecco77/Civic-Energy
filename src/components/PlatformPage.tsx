import { Link } from 'react-router-dom';
import { BrandPage, PageHero, Section, Btn, Grid, Cell, ClosingCTA, Eyebrow, INK, ACCENT , stampOf } from './brand';
import { LICENSE_LOOKUP_URL } from '../data/contractors';

/* How it works: the owner journey from the strategy doc, from finding the building to verified savings. */

const JOURNEY = [
  ['Find the building', "Search 54,000 buildings in six cities' benchmarking data, or enter your bills if yours is not in it."],
  ['See the fine and the loss', 'The fine under your city\'s law, this period and next, and the energy dollars lost against similar buildings in the same city.'],
  ['Pick the fixes', 'Ranked by how much of the gap they close and how fast they pay back, each tagged with its utility rebate or PACE financing.'],
  ['Get matched', 'Each fix maps to one contractor trade. Request quotes from licensed contractors in that trade.'],
  ['Sign', 'One agreement with Civic, shared savings or a fixed fee. A separate install contract between you and the contractor.'],
  ['Verify', '12 months after the work, each bill is compared with a weather-adjusted baseline before any savings share is billed.'],
];

const ROUTING = [
  ['LED lighting and controls', 'Lighting and controls', 'Electric utility rebates'],
  ['Heating and cooling tune-up, rooftop unit controls, drives', 'HVAC and mechanical', 'Electric and gas utility rebates'],
  ['Air sealing and insulation', 'Building envelope', 'Gas utility rebates'],
  ['Boiler or water heater replacement', 'HVAC and mechanical', 'Gas utility rebates'],
  ['Building automation, retro-commissioning', 'Controls or energy engineer', 'Electric and gas utility rebates'],
  ['Not sure where to start', 'Energy auditor', 'Free utility assessments first'],
];

const SOURCES = [
  ['High', '12 months of bills or the utility\'s Green Button data', 'Real use and cost, month by month. Required before a shared-savings agreement is signed.'],
  ['Medium', "The city's benchmarking data or your ENERGY STAR Portfolio Manager account", 'What the building reports to the City every year.'],
  ['Low', 'A short questionnaire: type, size, age, heating fuel, hours', 'Good enough for a first estimate when nothing else exists.'],
];

export function PlatformPage() {
  return (
    <BrandPage>
      <PageHero art="platform" eyebrow="How it works" title={<>From your building's number to a verified bill</>} lead="Civic carries one building through four steps, diagnose, plan, fix and verify, with one partner from start to finish. Every screen ends in a next step you can take today.">
        <Btn to="/search">Find my building</Btn>
        <Btn to="/pricing" variant="ghost">See pricing</Btn>
      </PageHero>

      <Section eyebrow="The owner journey" title="Six steps, one partner">
        <Grid cols={3}>
          {JOURNEY.map(([t, d], i) => (
            <Cell key={t} {...stampOf(t)} className="min-h-[220px]">
              <p className="font-geist text-xl">{t}</p>
              <p className="text-sm text-primary/65 mt-2 leading-relaxed">{d}</p>
            </Cell>
          ))}
        </Grid>
      </Section>

      <Section eyebrow="Plan to installed" title="Every fix routes to the right trade and the right rebate" lead="You never have to work out who does what. Each action in your plan comes with the contractor trade that installs it and the utility program that helps pay for it.">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-t border-primary/15">
            <thead><tr className="text-primary/50"><th className="py-4 pr-4 font-normal">Fix</th><th className="py-4 pr-4 font-normal">Contractor trade</th><th className="py-4 font-normal">Rebate source</th></tr></thead>
            <tbody className="divide-y divide-primary/10 border-y border-primary/15">
              {ROUTING.map((r) => <tr key={r[0]}><td className="py-4 pr-4 font-medium">{r[0]}</td><td className="py-4 pr-4 text-primary/65">{r[1]}</td><td className="py-4 text-primary/65">{r[2]}</td></tr>)}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-primary/45 mt-4">Federal 179D and 25C incentives have ended for new projects, so utility rebates and C-PACE now do most of the work. Rebate amounts change, so your plan lists the program and you confirm the current amount.</p>
      </Section>

      <Section eyebrow="Vetted contractors" title="Licensed, insured, and accountable" lead="A contractor partner must hold an active state or city license where the work is, show proof of insurance and give three references. Partners with two complaints are removed.">
        <div className="flex flex-wrap gap-3">
          <Btn to="/contractors">Browse contractors</Btn>
          <Btn href={LICENSE_LOOKUP_URL} variant="ghost">City license lookup</Btn>
        </div>
      </Section>

      <Section eyebrow="Your data" title="The more real data, the more certain the numbers" lead="Public data starts the conversation. Your own bills make it exact. Every building page shows how sure its numbers are.">
        <Grid cols={3}>
          {SOURCES.map(([lvl, src, d]) => (
            <Cell key={lvl} {...stampOf(lvl)} className="min-h-[200px]">
              <Eyebrow>{lvl} confidence</Eyebrow>
              <p className="font-geist text-xl mt-4">{src}</p>
              <p className="text-sm text-primary/65 mt-3">{d}</p>
            </Cell>
          ))}
        </Grid>
      </Section>

      <Section eyebrow="Verify" title="Savings measured, not promised" lead="Before any work starts, we agree a baseline in writing. After the work, every month is compared with the same month before it, adjusted for weather, following the IPMVP measurement method. Shared-savings fees are billed only on what the bills prove.">
        <p className="text-sm text-primary/60">Read <Link to="/methodology" className="underline">how we estimate</Link> and <Link to="/data-sources" className="underline">where the data comes from</Link>.</p>
      </Section>
      <ClosingCTA />
    </BrandPage>
  );
}

export default PlatformPage;
