/* Civic compliance engine: one set of rules per city with a building performance law.
   Every number here comes from the city's published rules (sources on each city). Where a
   city sets targets building by building (Denver, Washington State, St. Louis, DC), the
   owner enters the target from their city notice and we do the arithmetic. */

export type CityId = 'nyc' | 'wa' | 'boston' | 'denver' | 'dc' | 'stl' | 'chicago';
export type Metric = 'emissions' | 'eui' | 'score' | 'none';
export type Stage = 'Fining' | 'Deadline' | 'Watch' | 'Test bench';

export interface TypeRow { key: string; label: string; limits: [number, number] } // kgCO2e/sf/yr for emission cities
export interface Deadline { date: string; label: string }
export interface Source { label: string; url: string }

export interface City {
  id: CityId; name: string; state: string; law: string; short: string;
  metric: Metric; stage: Stage; order: number;
  covered: string; minSf: number; buildings: string;
  penalty: string; periods: [string, string];
  factors?: { elec: number; gas: number; oil: number; steam: number }; // tCO2e per kWh / kBtu
  types: TypeRow[];
  deadlines: Deadline[];
  why: string; notes: string[]; sources: Source[];
  img: string; pos: string;
}

const NYC_F = { elec: 0.000288962, gas: 0.00005311, oil: 0.00007421, steam: 0.00004493 };

export const CITIES: City[] = [
  {
    id: 'nyc', name: 'New York City', state: 'NY', law: 'Local Law 97', short: 'LL97',
    metric: 'emissions', stage: 'Fining', order: 1,
    covered: 'Most buildings over 25,000 sq ft', minSf: 25000, buildings: 'About 50,000 buildings',
    penalty: '$268 per ton of CO2e over the limit, every year', periods: ['2024 to 2029', '2030 to 2034'],
    factors: NYC_F,
    types: [
      { key: 'R-2', label: 'Multifamily (R-2)', limits: [6.75, 4.07] },
      { key: 'B', label: 'Office (B)', limits: [8.46, 4.53] },
      { key: 'M', label: 'Retail (M)', limits: [11.81, 4.03] },
      { key: 'R-1', label: 'Hotel (R-1)', limits: [9.87, 5.26] },
      { key: 'E', label: 'School (E)', limits: [7.58, 3.44] },
      { key: 'A', label: 'Assembly (A)', limits: [10.74, 4.2] },
      { key: 'I-1', label: 'Assisted living (I-1)', limits: [11.38, 5.98] },
      { key: 'H', label: 'Hospital or lab (I-2, H)', limits: [23.81, 11.93] },
      { key: 'F', label: 'Factory (F)', limits: [5.74, 1.67] },
      { key: 'S', label: 'Storage (S, U)', limits: [4.26, 1.1] },
    ],
    deadlines: [
      { date: '2027-05-01', label: 'Annual emissions report for calendar 2026' },
      { date: '2028-05-01', label: 'Annual emissions report for calendar 2027' },
      { date: '2030-01-01', label: 'Stricter 2030 limits take effect' },
    ],
    why: 'Biggest market and the clearest fine. 57% of covered buildings do not meet the 2030 limits yet.',
    notes: ['Limits shown are the law\'s occupancy-group limits. Your exact limit is on the city\'s Covered Buildings List.', 'Emissions use the city\'s fixed coefficients for electricity, gas, oil and steam.'],
    sources: [
      { label: 'NYC Buildings: LL97', url: 'https://nyc.gov/ll97' },
      { label: 'LL97 limits by occupancy group', url: 'https://www.ny-engineers.com/blog/local-law-97-of-2019' },
      { label: 'Coefficients and penalty example', url: 'https://ny-engineers.com/blog/how-much-will-my-building-be-charged-for-emissions-under-local-law-97' },
      { label: '2030 readiness (43% meet)', url: 'https://www.environmentenergyleader.com/articles/45382-nyc-local-law-97-2030-limits-make-retrofit-timing-urgent' },
    ],
    img: './river.jpg', pos: '50% 50%',
  },
  {
    id: 'wa', name: 'Washington State', state: 'WA', law: 'Clean Buildings Performance Standard', short: 'CBPS',
    metric: 'eui', stage: 'Deadline', order: 2,
    covered: 'Tier 1: commercial buildings over 50,000 sq ft', minSf: 50000, buildings: '3,659 buildings due June 2027',
    penalty: 'Up to $5,000 plus $1 per sq ft a year, accruing daily', periods: ['Current cycle', 'Next cycle'],
    types: [
      { key: 'office', label: 'Office', limits: [0, 0] }, { key: 'retail', label: 'Retail', limits: [0, 0] },
      { key: 'hotel', label: 'Hotel', limits: [0, 0] }, { key: 'school', label: 'School', limits: [0, 0] },
      { key: 'warehouse', label: 'Warehouse', limits: [0, 0] }, { key: 'other', label: 'Other commercial', limits: [0, 0] },
    ],
    deadlines: [
      { date: '2026-12-03', label: 'Conditional compliance applications (2027 group)' },
      { date: '2027-06-01', label: 'Compliance due: 90,000 to 220,000 sq ft' },
      { date: '2028-06-01', label: 'Compliance due: 50,000 to 90,000 sq ft' },
    ],
    why: 'Thousands of mid-size buildings share one 2027 deadline, with fewer software tools focused there.',
    notes: ['Your energy use target (EUIt) comes from the state standard for your building type. Enter it from the Clean Buildings Portal.', 'An approved mitigation plan cuts the penalty to at most 30% of $5,000 plus $0.20 per sq ft a year.'],
    sources: [
      { label: 'WA Commerce: CBPS', url: 'https://www.commerce.wa.gov/cbps/' },
      { label: '2027 cohort and penalties', url: 'https://www.environmentenergyleader.com/articles/45534-washington-clean-buildings-2027-conditional-compliance-deadline' },
    ],
    img: './lakefront.jpg', pos: '50% 60%',
  },
  {
    id: 'boston', name: 'Boston', state: 'MA', law: 'BERDO 2.0', short: 'BERDO',
    metric: 'emissions', stage: 'Fining', order: 3,
    covered: '35,000+ sq ft or 35+ units since 2025; 20,000+ sq ft from 2030', minSf: 20000, buildings: 'Large buildings: 5% of buildings, 40% of emissions',
    penalty: '$234 per ton of CO2e over the limit (alternative compliance payment)', periods: ['2025 to 2029', '2030 to 2034'],
    factors: { elec: 0.000239, gas: 0.00005311, oil: 0.00007421, steam: 0.0000664 },
    types: [
      { key: 'multifamily', label: 'Multifamily housing', limits: [4.1, 2.4] },
      { key: 'office', label: 'Office', limits: [5.3, 3.2] },
      { key: 'retail', label: 'Retail', limits: [7.1, 3.4] },
      { key: 'lodging', label: 'Lodging', limits: [5.8, 3.7] },
      { key: 'education', label: 'Education', limits: [3.9, 2.4] },
      { key: 'college', label: 'College or university', limits: [10.2, 5.3] },
      { key: 'assembly', label: 'Assembly', limits: [7.8, 4.6] },
      { key: 'healthcare', label: 'Healthcare', limits: [15.4, 10.0] },
      { key: 'food', label: 'Food sales and service', limits: [17.4, 10.9] },
      { key: 'services', label: 'Services', limits: [7.5, 4.5] },
      { key: 'storage', label: 'Storage', limits: [5.4, 2.8] },
      { key: 'lab', label: 'Technology or science', limits: [19.2, 11.1] },
      { key: 'industrial', label: 'Manufacturing or industrial', limits: [23.9, 15.3] },
    ],
    deadlines: [
      { date: '2027-05-15', label: 'Annual BERDO report for calendar 2026' },
      { date: '2030-01-01', label: 'Stricter limits; 20,000 to 34,999 sq ft buildings join' },
    ],
    why: 'Fines comparable to New York, a second group joins in 2030, and many condo associations are covered.',
    notes: ['Boston sets its own fuel emissions factors each year. Electricity here uses an approximate New England grid factor; check your BERDO calculator result.'],
    sources: [
      { label: 'Boston: building above its limit', url: 'https://boston.gov/news/my-building-above-its-emissions-limit-what-can-i-do-now' },
      { label: 'BERDO emissions standards by use', url: 'https://southeastfloridaclimatecompact.org/wp-content/uploads/2025/01/Boston_BERDO-Presentation-for-SEFL_Callan.pdf' },
      { label: 'BERDO compliance years', url: 'https://www.boston.gov/sites/default/files/berdo/BERDO_EmissionsCompliance.pdf' },
    ],
    img: './cutaway.jpg', pos: '50% 40%',
  },
  {
    id: 'denver', name: 'Denver', state: 'CO', law: 'Energize Denver', short: 'Energize Denver',
    metric: 'eui', stage: 'Deadline', order: 4,
    covered: 'Commercial and multifamily over 25,000 sq ft', minSf: 25000, buildings: 'Thousands of large buildings',
    penalty: '$0.30 per kBtu over target, up to $0.70', periods: ['2028 interim target', '2032 final target'],
    types: [
      { key: 'multifamily', label: 'Multifamily', limits: [0, 0] }, { key: 'office', label: 'Office', limits: [0, 0] },
      { key: 'retail', label: 'Retail', limits: [0, 0] }, { key: 'hotel', label: 'Hotel', limits: [0, 0] },
      { key: 'other', label: 'Other', limits: [0, 0] },
    ],
    deadlines: [
      { date: '2027-06-01', label: 'Annual benchmarking report' },
      { date: '2028-06-01', label: 'Interim energy target' },
      { date: '2032-06-01', label: 'Final energy target' },
    ],
    why: 'One of the most demanding standards, with targets pushed to 2028 and 2032 that owners must plan for now.',
    notes: ['Targets are set building by building from a 2019 baseline. Enter your interim and final target EUI from your city letter.', 'Updated rules effective August 2026 add timeline adjustments and phased plans.'],
    sources: [
      { label: 'Energize Denver', url: 'https://denvergov.org/Government/Agencies-Departments-Offices/Agencies-Departments-Offices-Directory/Climate-Action-Sustainability-and-Resiliency/Regulations/Energize-Denver' },
      { label: 'Deadlines moved to 2028 and 2032', url: 'https://www.facilitiesdive.com/news/denver-adds-flexibility-to-building-performance-guidelines/744875/' },
      { label: 'Penalty per kBtu (CBRE)', url: 'https://mktgdocs.cbre.com/2299/0e746ae4-20ab-4dd4-8218-9f8dbb9b7df9-263739335/v032024/energize-denver-2024-final.pdf' },
    ],
    img: './rooftop.jpg', pos: '50% 50%',
  },
  {
    id: 'dc', name: 'Washington, DC', state: 'DC', law: 'Building Energy Performance Standards', short: 'BEPS',
    metric: 'score', stage: 'Watch', order: 5,
    covered: 'Private buildings over 50,000 sq ft (Cycle 1)', minSf: 50000, buildings: 'About 900 of 1,800 missed the standard',
    penalty: 'Up to $10 per sq ft, capped at $7.5 million, reduced by progress made', periods: ['Cycle 1 result', 'Cycle 2'],
    types: [
      { key: 'multifamily', label: 'Multifamily', limits: [0, 0] }, { key: 'office', label: 'Office', limits: [0, 0] },
      { key: 'hotel', label: 'Hotel', limits: [0, 0] }, { key: 'other', label: 'Other', limits: [0, 0] },
    ],
    deadlines: [
      { date: '2027-04-01', label: 'Request a compliance delay or exemption' },
      { date: '2027-05-01', label: 'Verified 2026 benchmarking data due' },
      { date: '2027-06-01', label: 'Penalty assessments begin (expected 2027)' },
    ],
    why: 'The steepest per-square-foot penalty. Cycle 1 just closed, so the next buying window is Cycle 2.',
    notes: ['A building that misses its ENERGY STAR standard owes up to $10 per sq ft, reduced in proportion to energy savings made toward the required 20%.'],
    sources: [
      { label: 'Holland & Knight: Cycle 1 ends', url: 'https://www.hklaw.com/en/insights/publications/2026/10/the-finish-line-approaches' },
      { label: 'DC BEPS penalties', url: 'https://envigilance.com/blog/dc-beps-penalties/' },
    ],
    img: './heat-tower.jpg', pos: '50% 40%',
  },
  {
    id: 'stl', name: 'St. Louis', state: 'MO', law: 'Building Energy Performance Standard', short: 'BEPS',
    metric: 'eui', stage: 'Watch', order: 6,
    covered: 'Buildings over 50,000 sq ft', minSf: 50000, buildings: 'About half are out of compliance',
    penalty: 'Up to $500 a day (not being assessed yet)', periods: ['Current cycle', 'Next cycle'],
    types: [
      { key: 'multifamily', label: 'Multifamily', limits: [0, 0] }, { key: 'office', label: 'Office', limits: [0, 0] },
      { key: 'other', label: 'Other', limits: [0, 0] },
    ],
    deadlines: [
      { date: '2027-05-01', label: 'Annual benchmarking report; affordable housing and worship standard due' },
    ],
    why: 'The first Midwest standard. Fines exist on paper, so this is a watch market until the city enforces.',
    notes: ['St. Louis can also withhold occupancy permits. Enter your property type\'s standard EUI from the city table.'],
    sources: [
      { label: 'St. Louis Magazine: half out of compliance', url: 'https://www.stlmag.com/news/st-louis-building-performance-standards/' },
      { label: 'City of St. Louis BEPS', url: 'https://www.stlouis-mo.gov/government/departments/public-safety/building/building-performance/property-compliance.cfm' },
    ],
    img: './cutaway-tall.jpg', pos: '50% 40%',
  },
  {
    id: 'chicago', name: 'Chicago', state: 'IL', law: 'Energy Benchmarking Ordinance', short: 'Benchmarking',
    metric: 'none', stage: 'Test bench', order: 7,
    covered: 'Buildings over 50,000 sq ft report yearly', minSf: 50000, buildings: '3,852 buildings in the public data',
    penalty: 'No performance penalty; reporting only', periods: ['Today', 'If a standard passes'],
    types: [
      { key: 'multifamily', label: 'Multifamily', limits: [0, 0] }, { key: 'office', label: 'Office', limits: [0, 0] },
      { key: 'other', label: 'Other', limits: [0, 0] },
    ],
    deadlines: [{ date: '2027-06-01', label: 'Annual benchmarking report' }],
    why: 'Home base. Every Chicago building is searchable today, and the tools are ready if the city passes a standard.',
    notes: ['Chicago requires reporting but not improvement, so the value here is energy savings, not fines.'],
    sources: [{ label: 'Chicago Energy Benchmarking', url: 'https://chicago.gov/city/en/depts/mayor/supp_info/chicago-energy-benchmarking/ChicagoEnergyBenchmarkingOverview.html' }],
    img: './lake-sunset.jpg', pos: '50% 70%',
  },
];

export const cityById = (id: string) => CITIES.find((c) => c.id === id);

/* ---------- One building, any city ---------- */
export interface CBuilding {
  id?: string; name: string; address?: string; city: CityId; type: string; sqft: number;
  kwh: number; therms: number; oilGal: number; steamKbtu: number;
  targetEui?: number; targetEui2?: number; // EUI cities (target now, next)
  score?: number; standard?: number; reductionPct?: number; // DC
  plan?: boolean; // WA mitigation plan
  measures?: string[];
  status?: string; createdAt?: string;
}

const KBTU = { kwh: 3.412, therm: 100, oilGal: 138.5 };

export function siteKbtu(b: Pick<CBuilding, 'kwh' | 'therms' | 'oilGal' | 'steamKbtu'>) {
  return b.kwh * KBTU.kwh + b.therms * KBTU.therm + b.oilGal * KBTU.oilGal + b.steamKbtu;
}

export interface Period { label: string; limit: number; actual: number; unit: string; over: number; fine: number; ok: boolean; note?: string; per?: 'year' | 'cycle' }
export interface Assessment { city: City; eui: number; tons: number; periods: [Period, Period]; energyCost: number }

export const PRICES = { kwh: 0.2, therm: 1.3, oilGal: 4, steamKbtu: 0.035 };
/* Typical commercial energy prices by city. Electricity: EIA 2024 average commercial price by state.
   Gas, oil and steam: typical commercial prices; replace with the building's own rates when known. */
export const RATES: Record<CityId, { kwh: number; therm: number; oilGal: number; steamKbtu: number; state: string }> = {
  nyc: { kwh: 0.188, therm: 1.1, oilGal: 4, steamKbtu: 0.035, state: 'New York' },
  boston: { kwh: 0.209, therm: 1.6, oilGal: 4, steamKbtu: 0.035, state: 'Massachusetts' },
  wa: { kwh: 0.1, therm: 1.2, oilGal: 4, steamKbtu: 0.03, state: 'Washington' },
  denver: { kwh: 0.117, therm: 0.8, oilGal: 3.8, steamKbtu: 0.025, state: 'Colorado' },
  dc: { kwh: 0.171, therm: 1.3, oilGal: 4, steamKbtu: 0.03, state: 'District of Columbia' },
  stl: { kwh: 0.103, therm: 1.0, oilGal: 3.8, steamKbtu: 0.02, state: 'Missouri' },
  chicago: { kwh: 0.095, therm: 0.85, oilGal: 3.8, steamKbtu: 0.0085, state: 'Illinois' },
};
export const RATES_SOURCE = { label: 'EIA, 2024 average commercial electricity price by state', url: 'https://www.eia.gov/electricity/sales_revenue_price/pdf/table_4.pdf' };
export const energyCost = (b: CBuilding) => { const r = RATES[b.city] || PRICES; return b.kwh * r.kwh + b.therms * r.therm + b.oilGal * r.oilGal + b.steamKbtu * r.steamKbtu; };

export function assess(b: CBuilding): Assessment {
  const city = cityById(b.city)!;
  const sf = Math.max(1, b.sqft || 0);
  const eui = siteKbtu(b) / sf;
  const f = city.factors;
  const tons = f ? b.kwh * f.elec + b.therms * 100 * f.gas + b.oilGal * KBTU.oilGal * f.oil + b.steamKbtu * f.steam : 0;
  const mk = (i: 0 | 1): Period => {
    const label = city.periods[i];
    if (city.metric === 'emissions') {
      const row = city.types.find((t) => t.key === b.type) || city.types[0];
      const limit = (row.limits[i] * sf) / 1000; // tons
      const over = Math.max(0, tons - limit);
      const rate = city.id === 'nyc' ? 268 : 234;
      return { label, limit, actual: tons, unit: 'tCO2e', over, fine: over * rate, ok: over <= 0 };
    }
    if (city.metric === 'eui') {
      const t = i === 0 ? b.targetEui : (b.targetEui2 ?? b.targetEui);
      if (!t) return { label, limit: 0, actual: eui, unit: 'kBtu/sf', over: 0, fine: 0, ok: true, note: 'Enter your target EUI to see the fine.' };
      const over = Math.max(0, eui - t);
      let fine = 0;
      if (over > 0) {
        if (city.id === 'denver') fine = over * sf * 0.3;
        else if (city.id === 'wa') fine = b.plan ? 0.3 * 5000 + 0.2 * sf : 5000 + 1 * sf;
        else if (city.id === 'stl') fine = 500 * 365;
      }
      return { label, limit: t, actual: eui, unit: 'kBtu/sf', over, fine, ok: over <= 0, note: city.id === 'stl' && over > 0 ? 'Maximum on paper; the city is not assessing fines yet.' : undefined };
    }
    if (city.metric === 'score') {
      if (b.score == null || b.standard == null) return { label, limit: 0, actual: 0, unit: 'score', over: 0, fine: 0, ok: true, note: 'Enter your ENERGY STAR score and standard.' };
      const ok = b.score >= b.standard;
      const progress = Math.min(1, Math.max(0, (b.reductionPct || 0) / 20));
      const fine = ok ? 0 : Math.min(7_500_000, 10 * sf * (1 - progress));
      return { label, limit: b.standard, actual: b.score, unit: 'score', over: ok ? 0 : b.standard - b.score, fine, ok, per: 'cycle', note: ok ? undefined : `Reduced by ${Math.round(progress * 100)}% for savings made.` };
    }
    return { label, limit: 0, actual: eui, unit: 'kBtu/sf', over: 0, fine: 0, ok: true, note: 'No performance penalty in this city.' };
  };
  return { city, eui, tons, periods: [mk(0), mk(1)], energyCost: energyCost(b) };
}

/* ---------- Upgrade planner: typical measures, planning-level costs ---------- */
export interface Measure { key: string; label: string; costSf: number; note: string; apply: (b: CBuilding) => CBuilding }
const heat = (b: CBuilding, k: number): CBuilding => ({ ...b, therms: b.therms * (1 - k), oilGal: b.oilGal * (1 - k), steamKbtu: b.steamKbtu * (1 - k) });
export const MEASURES: Measure[] = [
  { key: 'rcx', label: 'Retro-commissioning and controls tune-up', costSf: 0.3, note: 'About 10% off all fuels', apply: (b) => ({ ...heat(b, 0.1), kwh: b.kwh * 0.9 }) },
  { key: 'led', label: 'LED lighting and controls', costSf: 1.5, note: 'About 15% off electricity', apply: (b) => ({ ...b, kwh: b.kwh * 0.85 }) },
  { key: 'steam', label: 'Boiler or steam system controls', costSf: 0.5, note: 'About 10% off heating fuel', apply: (b) => heat(b, 0.1) },
  { key: 'env', label: 'Air sealing and insulation', costSf: 2, note: 'About 12% off heating fuel', apply: (b) => heat(b, 0.12) },
  { key: 'dhw', label: 'Heat pump water heating', costSf: 2.5, note: 'About 20% of heating fuel moves to electricity', apply: (b) => {
    const moved = (b.therms * 100 + b.oilGal * KBTU.oilGal + b.steamKbtu) * 0.2;
    return { ...heat(b, 0.2), kwh: b.kwh + (moved * 0.8) / (3.0 * KBTU.kwh) };
  } },
  { key: 'hp', label: 'Heat pumps for space heating', costSf: 15, note: 'About 70% of heating fuel moves to electricity', apply: (b) => {
    const moved = (b.therms * 100 + b.oilGal * KBTU.oilGal + b.steamKbtu) * 0.7;
    return { ...heat(b, 0.7), kwh: b.kwh + (moved * 0.8) / (2.8 * KBTU.kwh) };
  } },
];
export const MEASURE_NOTE = 'Planning-level costs and savings from typical projects. Get contractor quotes before deciding.';

export function withMeasures(b: CBuilding, keys: string[]) {
  return MEASURES.filter((m) => keys.includes(m.key)).reduce((x, m) => m.apply(x), b);
}
export function planCost(b: CBuilding, keys: string[]) {
  return MEASURES.filter((m) => keys.includes(m.key)).reduce((s, m) => s + m.costSf * b.sqft, 0);
}

/* ---------- Sample portfolio (fictional buildings, realistic numbers) ---------- */
export const SAMPLE: CBuilding[] = [
  { id: 's1', name: 'Riverside Co-op (sample)', address: 'Upper West Side, Manhattan', city: 'nyc', type: 'R-2', sqft: 62000, kwh: 520000, therms: 54000, oilGal: 0, steamKbtu: 0 },
  { id: 's2', name: 'Fulton Office (sample)', address: 'Downtown Brooklyn', city: 'nyc', type: 'B', sqft: 88000, kwh: 1650000, therms: 22000, oilGal: 0, steamKbtu: 1200000 },
  { id: 's3', name: 'Harbor Condos (sample)', address: 'South Boston', city: 'boston', type: 'multifamily', sqft: 48000, kwh: 410000, therms: 26000, oilGal: 0, steamKbtu: 0 },
  { id: 's4', name: 'Union Station Lofts (sample)', address: 'LoDo, Denver', city: 'denver', type: 'multifamily', sqft: 71000, kwh: 690000, therms: 31000, oilGal: 0, steamKbtu: 0, targetEui: 70, targetEui2: 62 },
  { id: 's5', name: 'Pike Commerce Center (sample)', address: 'Downtown Seattle', city: 'wa', type: 'office', sqft: 140000, kwh: 2300000, therms: 24000, oilGal: 0, steamKbtu: 0, targetEui: 56, targetEui2: 50 },
  { id: 's6', name: 'K Street Plaza (sample)', address: 'Downtown DC', city: 'dc', type: 'office', sqft: 120000, kwh: 2100000, therms: 30000, oilGal: 0, steamKbtu: 0, score: 58, standard: 71, reductionPct: 8 },
  { id: 's7', name: 'Loop Tower (sample)', address: 'The Loop, Chicago', city: 'chicago', type: 'office', sqft: 210000, kwh: 3400000, therms: 90000, oilGal: 0, steamKbtu: 0 },
];

export const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
export const num = (n: number, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });

/* CSV import: name,address,city,type,sqft,kwh,therms,oil_gal,steam_kbtu,target_eui,target_eui_next */
export function parseCsv(text: string): CBuilding[] {
  const lines = text.trim().split(/\r?\n/);
  const head = lines.shift()?.toLowerCase().split(',').map((s) => s.trim()) || [];
  const ix = (k: string) => head.indexOf(k);
  return lines.map((l) => l.split(',').map((s) => s.trim())).filter((r) => r.length > 2).map((r) => {
    const g = (k: string) => (ix(k) >= 0 ? r[ix(k)] : '');
    const n = (k: string) => +g(k) || 0;
    const city = (cityById(g('city').toLowerCase())?.id || 'nyc') as CityId;
    return { name: g('name') || 'Building', address: g('address'), city, type: g('type') || cityById(city)!.types[0].key, sqft: n('sqft'), kwh: n('kwh'), therms: n('therms'), oilGal: n('oil_gal'), steamKbtu: n('steam_kbtu'), targetEui: n('target_eui') || undefined, targetEui2: n('target_eui_next') || undefined };
  }).filter((b) => b.sqft > 0);
}
export const CSV_TEMPLATE = 'name,address,city,type,sqft,kwh,therms,oil_gal,steam_kbtu,target_eui,target_eui_next\nRiverside Co-op,Upper West Side,nyc,R-2,62000,520000,54000,0,0,,\nUnion Station Lofts,LoDo,denver,multifamily,71000,690000,31000,0,0,58,48\n';

/* ---------- Next steps: the smallest plan that gets a building under its next limit ---------- */
export function gapOf(b: CBuilding) { const p = assess(b).periods[1]; return p.limit > 0 && (assess(b).city.metric === 'emissions' || assess(b).city.metric === 'eui') ? p.over : 0; }

/* Greedy: keep adding the upgrade that removes the most gap per dollar until the building is under. */
export function smallestPlan(b: CBuilding): { keys: string[]; cost: number; closes: boolean } {
  const keys: string[] = [];
  let cur = gapOf(b);
  if (cur <= 0) return { keys, cost: 0, closes: true };
  while (cur > 0) {
    let best: { k: string; v: number; g: number } | null = null;
    for (const m of MEASURES) {
      if (keys.includes(m.key)) continue;
      const g = gapOf(withMeasures(b, [...keys, m.key]));
      const v = (cur - g) / Math.max(1, m.costSf * b.sqft);
      if (cur - g > 0 && (!best || v > best.v)) best = { k: m.key, v, g };
    }
    if (!best) break;
    keys.push(best.k); cur = best.g;
  }
  return { keys, cost: planCost(b, keys), closes: cur <= 0 };
}

export const daysUntil = (iso: string) => Math.ceil((new Date(iso + 'T12:00:00').getTime() - Date.now()) / 864e5);
export const nextDate = (c: City) => c.deadlines.find((d) => daysUntil(d.date) > 0) || null;
/* Length of the next period, in years, for the exposure figure. */
export const periodYears = (c: City) => c.id === 'nyc' || c.id === 'boston' ? 5 : c.id === 'denver' ? 4 : 1;
