import { PageHero, Btn } from './brand';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Home, Store, ExternalLink, CalendarCheck, ArrowRight } from '../icons';
import { formatCurrency } from '../services/financials';
import { QuoteRequest } from './QuoteRequest';
import { quoteRequestText } from '../data/contractors';
import { BrandSelect } from './Select';

type Kind = 'business' | 'home';

const TYPES: Record<Kind, { id: string; label: string; fixes: string[] }[]> = {
  business: [
    { id: 'restaurant', label: 'Restaurant or cafe', fixes: ['Clean and tune walk-in cooler and freezer (coils, door gaskets)', 'LED lighting with occupancy sensors in back rooms', 'Kitchen hood controls and a programmable thermostat'] },
    { id: 'retail', label: 'Retail store', fixes: ['LED lighting for sales floor and signs', 'Programmable or smart thermostat set to store hours', 'Door seals and an air curtain at the entrance'] },
    { id: 'office', label: 'Small office', fixes: ['LED lighting with occupancy sensors', 'Thermostat schedule for nights and weekends', 'Smart power strips for computers and printers'] },
    { id: 'grocery', label: 'Grocery or convenience store', fixes: ['Doors or night covers on open refrigerated cases', 'Refrigeration tune-up and LED case lighting', 'Variable speed controls on fans and compressors'] },
    { id: 'salon', label: 'Salon, gym or studio', fixes: ['Heat pump or high-efficiency water heater', 'LED lighting', 'Thermostat schedule and ventilation tune-up'] },
    { id: 'other', label: 'Other small business', fixes: ['LED lighting', 'HVAC tune-up and thermostat schedule', 'Air sealing around doors and windows'] },
  ],
  home: [
    { id: 'single', label: 'Single-family home or bungalow', fixes: ['Attic insulation and air sealing', 'Furnace tune-up or high-efficiency furnace', 'Smart thermostat'] },
    { id: 'twoflat', label: 'Two-flat or small apartment building', fixes: ['Air sealing and basement or attic insulation', 'Boiler tune-up and pipe insulation', 'LED lighting in common areas'] },
    { id: 'condo', label: 'Condo or apartment unit', fixes: ['Smart thermostat and window weatherstripping', 'LED bulbs and smart power strips', 'Low-flow showerheads and faucet aerators'] },
  ],
};

const AGES = [
  { id: 'old', label: 'Before 1980', waste: [0.15, 0.25] },
  { id: 'mid', label: '1980 to 2005', waste: [0.1, 0.18] },
  { id: 'new', label: 'After 2005', waste: [0.05, 0.12] },
];

const PROGRAMS: Record<Kind, { name: string; what: string; url: string }[]> = {
  business: [
    { name: 'ComEd free facility assessment', what: 'On-site visit for small businesses that finds energy-saving projects and the incentives for them.', url: 'https://comed.com/ways-to-save/for-your-business' },
    { name: 'Peoples Gas business energy savings', what: 'Free on-site assessments, free energy-saving products and rebates for small businesses.', url: 'https://www.peoplesgasdelivery.com/savings/business/rebates' },
    { name: 'Chicago PACE financing', what: 'Long-term financing for upgrades on commercial property, repaid through the property tax bill.', url: 'https://www.chicago.gov/city/en/depts/dcd/provdrs/ec_dev/svcs/chicago-pace.html' },
  ],
  home: [
    { name: 'ComEd home energy assessment', what: 'Free in-person or virtual review of your home, with free and discounted energy-saving products.', url: 'https://www.comed.com/HomeSavings' },
    { name: 'Chicago Bungalow Association', what: 'Free home energy savings assessments for single-family homes and two-flats, with ComEd and the gas utilities.', url: 'https://www.chicagobungalow.org/apply' },
    { name: 'Peoples Gas home energy rebates', what: 'Rebates for weatherization, heating and water heater upgrades.', url: 'https://www.peoplesgasdelivery.com/resrebateapp' },
    { name: 'Elevate', what: 'Free energy services for apartment buildings with two or more units, and nonprofits.', url: 'https://www.elevatenp.org' },
  ],
};

const MAINTENANCE: Record<Kind, { when: string; task: string }[]> = {
  business: [
    { when: 'Monthly', task: 'Check HVAC filters; clean cooler and freezer coils if you have them' },
    { when: 'Spring', task: 'Cooling tune-up; set thermostat schedules for summer hours' },
    { when: 'Fall', task: 'Heating tune-up; replace worn door seals and weatherstripping' },
    { when: 'Every year', task: 'Compare the last 12 utility bills with the year before' },
    { when: 'When equipment fails', task: 'Replace with a high-efficiency model and claim the utility rebate before you buy' },
  ],
  home: [
    { when: 'Monthly in winter', task: 'Check the furnace filter; replace when dirty' },
    { when: 'Spring', task: 'AC tune-up; clear leaves and debris around the outdoor unit' },
    { when: 'Fall', task: 'Furnace or boiler tune-up; seal drafts around doors and windows' },
    { when: 'Every year', task: 'Compare utility bills with last year; look into any month more than 15% higher' },
    { when: 'When equipment fails', task: 'Check rebates first, then replace with a high-efficiency model' },
  ],
};

const inputCls = 'w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-base text-primary focus:outline-none focus:ring-2 focus:ring-accent';

export function SmallBusinessPage() {
  const [kind, setKind] = useState<Kind>('business');
  const [typeId, setTypeId] = useState('restaurant');
  const [age, setAge] = useState('old');
  const [sqft, setSqft] = useState(2500);
  const [elec, setElec] = useState(900);
  const [gas, setGas] = useState(400);
  const [quote, setQuote] = useState<string | null>(null);

  const type = TYPES[kind].find((t) => t.id === typeId) || TYPES[kind][0];
  const ageInfo = AGES.find((a) => a.id === age) || AGES[0];

  const result = useMemo(() => {
    const annual = (Math.max(0, elec) + Math.max(0, gas)) * 12;
    const [lo, hi] = ageInfo.waste;
    return { annual, lo: annual * lo, hi: annual * hi, perSqft: sqft > 0 ? annual / sqft : 0 };
  }, [elec, gas, sqft, ageInfo]);

  const switchKind = (k: Kind) => {
    setKind(k);
    setTypeId(TYPES[k][0].id);
    if (k === 'home') { setSqft(1500); setElec(120); setGas(110); } else { setSqft(2500); setElec(900); setGas(400); }
  };

  return (
    <div className="bg-bg text-primary min-h-screen">
      {quote && <QuoteRequest text={quote} onClose={() => setQuote(null)} />}

      <PageHero art="smallbiz" eyebrow="Small business & home" title={<>Not in the city's data? Your bills are enough.</>} lead="The city only tracks buildings over 50,000 sq ft. For shops, restaurants, homes and two-flats, four numbers give a free estimate, the free ComEd and Peoples Gas help you qualify for, and a plan to keep the savings." />
      <div className="h-10" />
      <section className="px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto pb-16">
        <div className="flex gap-2 mb-6">
          <button onClick={() => switchKind('business')} className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium border min-h-[44px] ${kind === 'business' ? 'bg-primary text-white border-primary' : 'bg-white border-black/10'}`}>
            <Store className="w-4 h-4" /> Small business
          </button>
          <button onClick={() => switchKind('home')} className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium border min-h-[44px] ${kind === 'home' ? 'bg-primary text-white border-primary' : 'bg-white border-black/10'}`}>
            <Home className="w-4 h-4" /> Home
          </button>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-6">
          <div className="bg-white rounded-3xl p-6 border border-black/5 space-y-4">
            <div>
              <label htmlFor="sb-type" className="block text-sm font-medium text-primary/70 mb-1">Type</label>
              <BrandSelect id="sb-type" className={inputCls} value={type.id} onChange={(e) => setTypeId(e.target.value)}>
                {TYPES[kind].map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </BrandSelect>
            </div>
            <div>
              <label htmlFor="sb-age" className="block text-sm font-medium text-primary/70 mb-1">Built</label>
              <BrandSelect id="sb-age" className={inputCls} value={age} onChange={(e) => setAge(e.target.value)}>
                {AGES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
              </BrandSelect>
            </div>
            <div>
              <label htmlFor="sb-sqft" className="block text-sm font-medium text-primary/70 mb-1">Size (sq ft)</label>
              <input id="sb-sqft" type="number" min={0} className={inputCls} value={sqft || ''} onChange={(e) => setSqft(+e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sb-elec" className="block text-sm font-medium text-primary/70 mb-1">Avg. monthly electric ($)</label>
                <input id="sb-elec" type="number" min={0} className={inputCls} value={elec || ''} onChange={(e) => setElec(+e.target.value)} />
              </div>
              <div>
                <label htmlFor="sb-gas" className="block text-sm font-medium text-primary/70 mb-1">Avg. monthly gas ($)</label>
                <input id="sb-gas" type="number" min={0} className={inputCls} value={gas || ''} onChange={(e) => setGas(+e.target.value)} />
              </div>
            </div>
            <p className="text-xs text-primary/50">Use the average of your last 12 electric and gas bills. Nothing you enter leaves this page.</p>
          </div>

          <div className="bg-primary text-white rounded-3xl p-6 md:p-8 flex flex-col">
            <p className="text-sm text-white/70">Estimated money lost to waste each year</p>
            <p className="text-4xl md:text-5xl font-semibold tracking-tight mt-1">
              {formatCurrency(result.lo)} to {formatCurrency(result.hi)}
            </p>
            <p className="text-sm text-white/70 mt-2">
              Out of {formatCurrency(result.annual)} a year in energy bills{result.perSqft > 0 ? ` (${formatCurrency(result.perSqft)} per sq ft)` : ''}. Rough estimate from building age; a free utility assessment gives exact numbers.
            </p>
            <div className="mt-6 pt-6 border-t border-white/15">
              <p className="text-sm font-medium mb-3">Start with these three fixes</p>
              <ol className="space-y-2 list-decimal pl-5 text-white/90">
                {type.fixes.map((f) => <li key={f}>{f}</li>)}
              </ol>
            </div>
            <div className="mt-auto pt-6 flex flex-wrap gap-2">
              <button
                onClick={() => setQuote(quoteRequestText({ building: `${type.label}, about ${sqft.toLocaleString()} sq ft, built ${ageInfo.label.toLowerCase()}`, action: type.fixes.join('; '), budget: `bills about ${formatCurrency(result.annual)} a year` }))}
                className="bg-accent hover:bg-accent-dark text-white px-5 py-3 rounded-full font-medium text-sm min-h-[44px]"
              >
                Get matched with a contractor
              </button>
              <Link to="/contractors" className="bg-white/10 hover:bg-white/20 text-white px-5 py-3 rounded-full font-medium text-sm min-h-[44px] flex items-center gap-2">
                Browse contractors <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white border-y border-black/5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold tracking-tight mb-2">Claim the free help first</h2>
          <p className="text-primary/60 mb-8 max-w-2xl">In Chicago, these programs cost nothing to use (other cities have similar utility programs; ask your electric and gas utility). Book them before you pay for any work; Civic covers what they don't.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {PROGRAMS[kind].map((p) => (
              <a key={p.name} href={p.url} target="_blank" rel="noopener noreferrer" className="bg-bg rounded-3xl p-6 border border-black/5 hover:border-primary/30 transition-colors flex flex-col">
                <h3 className="text-lg font-semibold mb-2">{p.name}</h3>
                <p className="text-sm text-primary/60 flex-1">{p.what}</p>
                <span className="mt-4 text-sm font-medium flex items-center gap-1">Open program <ExternalLink className="w-4 h-4" /></span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold tracking-tight mb-2">Keep the savings: a maintenance plan</h2>
          <p className="text-primary/60 mb-8 max-w-2xl">Savings fade when equipment drifts. Five habits keep them.</p>
          <div className="bg-white rounded-3xl border border-black/5 divide-y divide-black/5">
            {MAINTENANCE[kind].map((m) => (
              <div key={m.when} className="flex flex-col sm:flex-row gap-1 sm:gap-6 p-5">
                <div className="flex items-center gap-2 sm:w-56 shrink-0 font-semibold">
                  <CalendarCheck className="w-5 h-5 text-accent" /> {m.when}
                </div>
                <p className="text-primary/70">{m.task}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
