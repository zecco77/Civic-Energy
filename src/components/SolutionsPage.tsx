import { Link, useParams } from 'react-router-dom';
import { BrandPage, PageHero, Section, Grid, Cell, ClosingCTA, Eyebrow, Btn } from './brand';
import { ArtKind } from './PageArt';

/* Solutions by customer. Same layout for each: their problem, how Civic fits the work they
   already do, and the tools they use. Energy consultants and ESCOs come first: they are the
   beachhead, because they buy building intelligence to win and scope projects. */

interface Sol { slug: string; short: string; eyebrow: string; title: string; lead: string; art: ArtKind; pains: [string, string][]; flow: [string, string][]; tools: [string, string, string][]; cta: [string, string]; note?: string }

export const SOLUTIONS: Sol[] = [
  {
    slug: 'energy-consultants', short: 'Energy consultants', eyebrow: 'For energy consultants', art: 'methodology',
    title: 'Know which buildings to call before you call.',
    lead: 'Civic turns six cities\' benchmarking data and seven building performance laws into ranked, sourced prospect lists, building profiles you can put in front of a client, and a pipeline to work them.',
    pains: [['Prospecting by hand', 'Finding which large buildings are worth a call means downloading city spreadsheets and cleaning them yourself.'], ['Every proposal starts from zero', 'Floor area, history, peer position and emissions get rebuilt for each building, each time.'], ['Thin evidence', 'Owners ask why their building and why now. A single year of EUI does not answer that.']],
    flow: [['Filter', 'Pick a type, ZIP or neighborhood and a minimum opportunity score in the explorer.'], ['Qualify', 'Open each building: score evidence, trend, peer position, permits and data gaps.'], ['Track', 'Save to a portfolio and move it through your pipeline with notes, tasks and follow-ups.'], ['Deliver', 'Export CSV or print a portfolio report with every source cited.']],
    tools: [['Building explorer', '/explorer', 'Filter 54,000 buildings in six cities and export the list'], ['Building profiles', '/explorer', 'Nine tabs of sourced intelligence per building'], ['Pipeline', '/portfolios?view=pipeline', 'Stages, deal value, follow-ups, notes'], ['Portfolio reports', '/portfolios', 'Printable, cited, client-ready']],
    cta: ['Start in the explorer', '/explorer'],
  },
  {
    slug: 'escos-and-retrofit', short: 'ESCOs and retrofit providers', eyebrow: 'For ESCOs and retrofit providers', art: 'contractors',
    title: 'Size the project before the audit.',
    lead: 'Rank buildings by opportunity, run a financial scenario with your own costs, and bring owners a payback, NPV and sensitivity range on the first call.',
    pains: [['Audits on the wrong buildings', 'Engineering time goes to buildings that never had much to save.'], ['Financing questions come first', 'Owners and lenders want payback and NPV before they agree to an audit.'], ['Long sales cycles', 'Deals stall when nobody tracks the follow-ups across dozens of buildings.']],
    flow: [['Screen', 'Score 60+ in your service area, sorted by modeled energy spend.'], ['Model', 'Edit rates, savings, cost per sq ft and incentives. See payback, NPV, ROI and a sensitivity grid.'], ['Propose', 'Share the building profile and a portfolio report with the owner.'], ['Deliver and verify', 'Join Civic\'s contractor network, or offer shared savings on a weather-adjusted baseline.']],
    tools: [['Financial scenarios', '/explorer', 'In every building profile'], ['Compare', '/compare', 'Up to four buildings side by side'], ['Contractor network', '/contractors', 'Matched by trade, license checked'], ['Savings agreement', '/agreement', 'No savings, no fee']],
    cta: ['Find projects', '/explorer?min=60&sort=cost'],
  },
  {
    slug: 'building-owners', short: 'Building owners', eyebrow: 'For building owners', art: 'pricing',
    title: 'See what your building is losing, for free.',
    lead: 'See what your building owes under its city\'s law, free. The compliance platform tracks every building\'s limit, gap and plan for $1,800 per building a year.',
    pains: [['No time to read the data', 'The City publishes your energy use, but not what it costs you or what to do about it.'], ['Rebates are scattered', 'Electric and gas utilities and PACE lenders all have programs, with different rules.'], ['Contractors are hard to vet', 'Licenses, trades and track records take hours to check.']],
    flow: [['Find your building', 'Search by address. Your free dashboard opens in seconds.'], ['See the loss', 'Spend, likely waste and how you compare with buildings like yours.'], ['Pick the fixes', 'Ranked by payback, with rebates stacked.'], ['Get it done', 'Licensed contractors, and a shared-savings option with no upfront cost.']],
    tools: [['Free dashboard', '/search', 'Your building, in seconds'], ['$149 report', '/payment', 'For your board, lender or insurer'], ['Bills check', '/small-business', 'For buildings not in the city data'], ['Shared savings', '/agreement', '10% of verified savings']],
    cta: ['Find my building', '/search'],
  },
  {
    slug: 'property-managers', short: 'Property managers', eyebrow: 'For property managers', art: 'about',
    title: 'Every building you manage, on one page.',
    lead: 'Portfolio KPIs, compliance status from the City record, alerts when performance moves, and a report you can send to each owner.',
    pains: [['Benchmarking deadlines', 'Reports are due to the City every June 1, with data verification every third year.'], ['Owners want a summary', 'Each owner wants their buildings ranked, with the reason behind each number.'], ['Changes go unnoticed', 'A jump in energy use often shows up a year late, in the next benchmarking report.']],
    flow: [['Import', 'Paste addresses or City IDs to build a portfolio.'], ['Monitor', 'Alerts on performance changes, reporting status and missing data.'], ['Prioritize', 'Buildings ranked by opportunity, with spend and emissions totals.'], ['Report', 'A printable portfolio report for each owner.']],
    tools: [['Portfolios', '/portfolios', 'KPIs, ranking, alerts'], ['Benchmarking checklist', '/tools/benchmarking-checklist', 'The City\'s steps, in order'], ['Data completeness', '/explorer', 'In every profile\'s Sources tab'], ['Portfolio reports', '/portfolios', 'Print or save as PDF']],
    cta: ['Build a portfolio', '/portfolios'],
  },
  {
    slug: 'real-estate-investors', short: 'Real estate investors', eyebrow: 'For real estate investors', art: 'data',
    title: 'Energy risk in the diligence file.',
    lead: 'Before you bid, see a building\'s energy cost per sq ft, its trend, its peers and its emissions, with the gaps in the data called out.',
    pains: [['Energy is an unknown line', 'Operating cost assumptions rarely use the building\'s own reported energy history.'], ['Emissions questions from LPs', 'Investors ask for emissions and intensity with sources.'], ['Comparing assets is slow', 'Each target building comes with a different set of documents.']],
    flow: [['Screen', 'Filter by type, size, era and neighborhood.'], ['Compare', 'Put targets side by side on cost per sq ft, trend and score.'], ['Model', 'Run an upgrade scenario to see value-add potential.'], ['Document', 'Export with sources and confidence levels.']],
    tools: [['Compare', '/compare', 'Up to four buildings'], ['Building profiles', '/explorer', 'History, emissions, financials'], ['ROI calculator', '/tools/roi', 'Any building, your own numbers'], ['CSV export', '/explorer', 'Into your own model']],
    cta: ['Compare buildings', '/compare'],
    note: 'Civic does not show ownership records yet, and modeled costs are not a substitute for the seller\'s bills.',
  },
];

export function SolutionsHub() {
  return (
    <BrandPage>
      <PageHero art="platform" eyebrow="Solutions" title={<>Built for the people who act on buildings.</>} lead="The same building intelligence, set up for the work each customer already does. Energy consultants and retrofit firms use it to find and win projects. Owners and managers use it to decide what to fix." />
      <Section>
        <Grid cols={3}>
          {SOLUTIONS.map((s, k) => (
            <Cell key={s.slug} stamp={['ClipboardCheck', 'Wrench', 'Building2', 'Layers', 'LineChart'][k]} label={s.short.split(' ')[0]} tone={k % 2 ? 'green' : 'orange'} className="min-h-[300px] flex flex-col">
              <Eyebrow>{s.eyebrow}</Eyebrow>
              <p className="font-geist text-2xl mt-3 leading-snug">{s.title}</p>
              <p className="text-sm text-primary/65 mt-3 flex-1">{s.lead}</p>
              <Link to={`/solutions/${s.slug}`} className="mt-5 text-sm underline">Read more</Link>
            </Cell>
          ))}
          <Cell stamp="Calculator" label="Tools" tone="green" className="min-h-[300px] flex flex-col">
            <Eyebrow>Free tools</Eyebrow>
            <p className="font-geist text-2xl mt-3 leading-snug">Try it without an account.</p>
            <p className="text-sm text-primary/65 mt-3 flex-1">The explorer, comparisons, a retrofit ROI calculator and the City benchmarking checklist.</p>
            <Link to="/tools" className="mt-5 text-sm underline">See the tools</Link>
          </Cell>
        </Grid>
      </Section>
      <ClosingCTA />
    </BrandPage>
  );
}

export function SolutionPage() {
  const { slug } = useParams();
  const s = SOLUTIONS.find((x) => x.slug === slug);
  if (!s) return <SolutionsHub />;
  return (
    <BrandPage>
      <PageHero art={s.art} eyebrow={s.eyebrow} title={s.title} lead={s.lead}>
        <div className="flex flex-wrap gap-3"><Btn to={s.cta[1]}>{s.cta[0]}</Btn><Btn to="/contact" variant="ghost">Book a demo</Btn></div>
      </PageHero>
      <Section eyebrow="The problem" title="What gets in the way today">
        <Grid cols={3}>{s.pains.map(([t, d], k) => <Cell key={t} stamp={['AlertTriangle', 'Clock', 'Search'][k]} label={['Problem', 'Time', 'Evidence'][k]} tone={k % 2 ? 'green' : 'orange'} className="min-h-[220px]"><p className="font-geist text-xl">{t}</p><p className="text-sm text-primary/65 mt-3 leading-relaxed">{d}</p></Cell>)}</Grid>
      </Section>
      <Section eyebrow="How Civic fits" title="Four steps, in the order you already work">
        <Grid cols={4}>{s.flow.map(([t, d], k) => <Cell key={t} className="min-h-[200px]"><p className="font-geist-mono text-xs text-primary/40">0{k + 1}</p><p className="font-geist text-xl mt-3">{t}</p><p className="text-sm text-primary/65 mt-3 leading-relaxed">{d}</p></Cell>)}</Grid>
      </Section>
      <Section eyebrow="What you use" title="The tools behind it">
        <Grid cols={4}>{s.tools.map(([t, to, d], k) => <Cell key={t} className="min-h-[160px] flex flex-col"><p className="font-geist text-lg">{t}</p><p className="text-sm text-primary/60 mt-2 flex-1">{d}</p><Link to={to} className="mt-4 text-sm underline">Open</Link></Cell>)}</Grid>
        {s.note && <p className="text-xs text-primary/50 mt-5">{s.note}</p>}
        <p className="text-sm text-primary/60 mt-8">Firms: Professional and Team plans are on the <Link to="/pricing#firms" className="underline">pricing page</Link>. During early access, every feature is open with a free account.</p>
      </Section>
      <ClosingCTA />
    </BrandPage>
  );
}
