import { BrandPage, PageHero, Section, Grid, Cell, ClosingCTA, Eyebrow , stampOf } from './brand';

/* Where the data comes from, and how Civic works when public data is not available. */

const SOURCES = [
  ['NYC Local Law 84 benchmarking', 'Yearly energy use, floor area, type and ENERGY STAR score for about 35,700 New York buildings.', 'Most buildings over 25,000 sq ft', 'https://data.cityofnewyork.us/d/5zyy-y8am'],
  ['Boston BERDO energy and water metrics', 'Reported energy use, emissions and ENERGY STAR scores for about 3,700 Boston buildings.', 'Buildings over 20,000 sq ft', 'https://data.boston.gov/dataset/b09a8b71-274b-4365-9ce6-49b8b44602ef'],
  ['Seattle Building Energy Benchmarking', 'Yearly energy use for about 3,750 Seattle buildings, used for Washington State.', 'Buildings over 20,000 sq ft', 'https://cos-data.seattle.gov/d/teqw-tu6e'],
  ['Energize Denver benchmarking', 'Energy use and each building\'s own interim and final targets, about 2,600 buildings.', 'Buildings over 25,000 sq ft', 'https://denvergov.org/energizedenver'],
  ['DC Building Energy Benchmarking', 'Yearly energy use and ENERGY STAR scores for about 4,400 DC buildings.', 'Private buildings over 25,000 sq ft', 'https://opendata.dc.gov/datasets/DCGIS::building-energy-benchmarking'],
  ['City of Chicago Energy Benchmarking', 'Yearly energy use, floor area, type and ENERGY STAR score for 3,852 buildings, 2014 to 2023.', 'Buildings over 50,000 sq ft', 'https://data.cityofchicago.org/Environment-Sustainable-Development/Chicago-Energy-Benchmarking/xq83-jr8c'],
  ['Utility Green Button data (ComEd first)', 'Billing and 15-minute interval data, updated daily, once you authorize it.', 'ComEd customers today', 'https://www.comed.com/'],
  ['Your utility bills', '12 months of use and cost from a PDF or photo.', 'Everyone, in any city', ''],
  ['ENERGY STAR Portfolio Manager', 'The same data your building files with the City, shared from your account.', 'Buildings that benchmark', 'https://www.energystar.gov/buildings/benchmark'],
  ['A short questionnaire', 'Type, size, age, heating fuel and hours.', 'Everyone', ''],
  ['NREL ComStock and ResStock', 'Modelled energy use by building type, as a benchmark.', 'Any building type', 'https://www.nrel.gov/buildings/comstock'],
  ['Cook County Assessor records', 'Size, age and use for almost every parcel.', 'All properties', 'https://www.cookcountyassessor.com/'],
];

const TECH = [
  ['Chicago Energy Benchmarking (xq83-jr8c)', 'Socrata SODA API and bulk download', '3,852 buildings, 2014 to 2023, 28,000+ yearly records', 'Yearly, after the June 1 reporting deadline', 'Bundled. Every building, every year'],
  ['Chicago Building Permits (ydr8-5enu)', 'Socrata SODA API', 'All City permits since 2006', 'Daily', 'Live lookup on each building page'],
  ['Cook County Assessor parcels', 'Cook County open data API', 'All parcels in the county', 'Yearly', 'Live PIN match by address'],
  ['ENERGY STAR Portfolio Manager', 'EPA web services, with the owner\'s sharing', 'Buildings that benchmark', 'Monthly or as entered', 'Planned'],
  ['ComEd Green Button Connect My Data', 'Utility authorization (OAuth)', 'ComEd customers who authorize', 'Daily, 15-minute intervals', 'Planned. Bill upload works today'],
  ['Utility bills', 'Upload: PDF, photo or CSV', 'Any building', 'When shared', 'Live. Read automatically'],
  ['US Census (ACS)', 'Census API', 'Every tract', 'Yearly', 'Planned, for neighborhood context'],
];

export function DataSourcesPage() {
  return (
    <BrandPage>
      <PageHero art="data" eyebrow="Data sources" title={<>Public data to start. Your data to be sure.</>} lead="Six cities' benchmarking data gives 54,000 large buildings a free first look. Bills and utility data you share make the numbers exact, and work for buildings the city does not cover." />

      <Section eyebrow="What we use" title="Ranked from most to least precise">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-t border-primary/15 min-w-[720px]">
            <thead><tr className="text-primary/50"><th className="py-4 pr-4 font-normal">Source</th><th className="py-4 pr-4 font-normal">What it gives</th><th className="py-4 font-normal">Who it covers</th></tr></thead>
            <tbody className="divide-y divide-primary/10 border-y border-primary/15">
              {SOURCES.map(([n, d, w, href]) => (
                <tr key={n}><td className="py-4 pr-4 font-medium">{href ? <a href={href} target="_blank" rel="noopener noreferrer" className="underline decoration-primary/30">{n}</a> : n}</td><td className="py-4 pr-4 text-primary/65">{d}</td><td className="py-4 text-primary/65">{w}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>


      <Section eyebrow="For technical buyers" title="Access, license and refresh for each source">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-t border-primary/15 min-w-[860px]">
            <thead><tr className="text-primary/50"><th className="py-4 pr-4 font-normal">Source</th><th className="py-4 pr-4 font-normal">Access</th><th className="py-4 pr-4 font-normal">Coverage and history</th><th className="py-4 pr-4 font-normal">Refresh</th><th className="py-4 font-normal">In Civic today</th></tr></thead>
            <tbody className="divide-y divide-primary/10 border-y border-primary/15">
              {TECH.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={`py-4 pr-4 ${i ? 'text-primary/65' : 'font-medium'}`}>{c}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-primary/45 mt-4">Licensing: City of Chicago and Cook County portal data are published under each portal's open data terms. Utility data is used only with the customer's authorization. Check each portal's terms before redistributing.</p>
      </Section>

      <Section eyebrow="How it fits together" title="From raw records to a decision">
        <Grid cols={4}>
          {[['Ingest', 'City benchmarking data bundled and refreshed each release. Permits and parcels looked up live.'], ['Resolve identity', 'Every year of a building joined under one Civic ID (CIV-CHI-xxxxxx), matched to parcel and permits by address.'], ['Validate and score', 'Out-of-range values dropped, nine-field completeness check, confidence level, opportunity score with evidence.'], ['Decide and verify', 'Financial scenarios, portfolios, pipeline and reports. Savings verified against a signed, weather-adjusted baseline.']].map(([t, d], k) => (
            <Cell key={t} stamp={['Database', 'Layers', 'Gauge', 'BadgeCheck'][k]} label={`Step ${k + 1}`} tone={k % 2 ? 'green' : 'orange'} className="min-h-[220px]"><p className="font-geist text-xl">{t}</p><p className="text-sm text-primary/65 mt-3 leading-relaxed">{d}</p></Cell>
          ))}
        </Grid>
      </Section>

      <Section eyebrow="Rates and weather" title="What turns energy into dollars">
        <Grid cols={3}>
          {[['Utility rates', 'Each state\'s average commercial electricity price (EIA) and a typical gas rate for the city, replaced by your own rates once you share bills.'], ['Weather', 'Heating and cooling degree days for Chicago, so a cold winter is not mistaken for a leaky building.'], ['Permits', 'City building permits for recent HVAC, envelope or lighting work, which lower the waste we assume for that area.']].map(([t, d]) => (
            <Cell key={t} {...stampOf(t)} className="min-h-[170px]"><p className="font-geist text-xl">{t}</p><p className="text-sm text-primary/65 mt-3">{d}</p></Cell>
          ))}
        </Grid>
      </Section>

      <Section eyebrow="Privacy" title="Your data stays yours" lead="The first report uses public data only. Bills and utility data you share are private to your account, used only for your building, and never sold.">
        <Eyebrow>The city dataset is bundled with the site, so search and comparisons keep working even if the city's portal changes.</Eyebrow>
      </Section>
      <ClosingCTA />
    </BrandPage>
  );
}

export default DataSourcesPage;
