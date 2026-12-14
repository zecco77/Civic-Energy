// Civic building intelligence: one canonical record per building, built from each city's public
// benchmarking data bundled with the site (Chicago, New York, Boston, Seattle, Denver, Washington DC).
// Everything here is computed from that public data. Modeled numbers are labeled as modeled.
import type { BenchmarkingData } from '../services/chicagoData';
import { loadBenchmarking } from '../services/localBenchmarking';
import { RATES, CityId } from './cities';

export const DATASET = {
  name: 'Chicago Energy Benchmarking',
  publisher: 'City of Chicago',
  url: 'https://data.cityofchicago.org/Environment-Sustainable-Development/Chicago-Energy-Benchmarking/xq83-jr8c',
  api: 'https://data.cityofchicago.org/resource/xq83-jr8c.json',
  cadence: 'Annual. Owners report by June 1 for the previous calendar year.',
};

/* Where each city's data comes from. */
export const DATASETS: Record<string, typeof DATASET> = {
  chicago: DATASET,
  nyc: { name: 'NYC Local Law 84 benchmarking', publisher: 'City of New York', url: 'https://data.cityofnewyork.us/d/5zyy-y8am', api: 'https://data.cityofnewyork.us/resource/5zyy-y8am.json', cadence: 'Annual. Owners report by May 1 for the previous calendar year.' },
  boston: { name: 'BERDO reported energy and water metrics', publisher: 'City of Boston', url: 'https://data.boston.gov/dataset/b09a8b71-274b-4365-9ce6-49b8b44602ef', api: 'https://data.boston.gov/api/3/action/datastore_search', cadence: 'Annual. Owners report by May 15.' },
  wa: { name: 'Seattle Building Energy Benchmarking', publisher: 'City of Seattle', url: 'https://cos-data.seattle.gov/d/teqw-tu6e', api: 'https://cos-data.seattle.gov/resource/teqw-tu6e.json', cadence: 'Annual. Owners report by June 1.' },
  denver: { name: 'Energize Denver benchmarking', publisher: 'City and County of Denver', url: 'https://denvergov.org/energizedenver', api: 'https://services1.arcgis.com/zdB7qR0BtYrg0Xpl/ArcGIS/rest/services/ODC__2022_Final_Master_Dataset/FeatureServer/28', cadence: 'Annual. Owners report by June 1.' },
  dc: { name: 'DC Building Energy Benchmarking', publisher: 'District of Columbia DOEE', url: 'https://opendata.dc.gov/datasets/DCGIS::building-energy-benchmarking', api: 'https://opendata.dc.gov', cadence: 'Annual. Owners report by June 1.' },
};
export const datasetFor = (city?: string) => DATASETS[city || 'chicago'] || DATASET;
export const CITY_NAMES: Record<string, string> = { chicago: 'Chicago', nyc: 'New York', boston: 'Boston', wa: 'Seattle', denver: 'Denver', dc: 'Washington, DC' };

// Pricing assumptions (editable in the financial tab): typical commercial rates for the building's city.
export const DEFAULTS = { elecRate: 0.095, gasRate: 0.85, steamRate: 0.0085, costPerSqFt: 6, discount: 0.07, years: 15, incentivePct: 15 };
export const ratesFor = (city?: string) => { const r = RATES[(city || 'chicago') as CityId] || RATES.chicago; return { ...DEFAULTS, elecRate: r.kwh, gasRate: r.therm, steamRate: r.steamKbtu }; };

export interface YearPoint { year: number; eui: number | null; wnEui: number | null; ghg: number | null; star: number | null; status: string; elec: number; gas: number; steam: number; rating: number | null }

export interface Signal { key: string; label: string; points: number; max: number; evidence: string; available: boolean }

export interface Building {
  city: string;            // chicago, nyc, boston, wa, denver, dc
  cityName: string;
  id: string;              // City benchmarking ID
  civicId: string;         // Canonical Civic ID
  name: string;
  address: string;
  zip: string;
  area: string;            // community area
  type: string;
  sqft: number;
  yearBuilt: number | null;
  lat: number | null;
  lon: number | null;
  latest: BenchmarkingData; // the latest record with energy data (or latest at all)
  latestYear: number;
  reportedYears: number;
  history: YearPoint[];
  eui: number | null;       // weather-normalized site EUI if available, else site EUI
  star: number | null;
  ghg: number | null;
  rating: number | null;    // Chicago Energy Rating 0-4
  status: string;
  // derived
  peerMedian: number | null;
  peerP25: number | null;
  peerCount: number;
  peerGroup: string;
  percentile: number | null; // share of peers using less energy per sq ft (higher = worse)
  trendPct: number | null;   // % change in EUI per year over recent reported years (positive = using more)
  score: number;             // opportunity score 0-100
  signals: Signal[];
  confidence: 'High' | 'Medium' | 'Low';
  confidenceWhy: string[];
  completeness: { field: string; ok: boolean; note: string }[];
  completenessPct: number;
  annualCost: number | null; // modeled at default rates
  categories: string[];      // upgrade categories worth investigating
  nextSteps: string[];
}

const num = (v?: string | null) => { const n = parseFloat(String(v ?? '')); return Number.isFinite(n) ? n : null; };

export const fmt = {
  money: (n: number | null | undefined) => { if (n == null || !Number.isFinite(n)) return 'n/a'; const a = Math.abs(n), g = n < 0 ? '-' : ''; return a >= 1e9 ? `${g}$${(a / 1e9).toFixed(2)}B` : a >= 1e6 ? `${g}$${(a / 1e6).toFixed(2)}M` : a >= 1e3 ? `${g}$${Math.round(a / 1e3).toLocaleString()}k` : `${g}$${Math.round(a).toLocaleString()}`; },
  int: (n: number | null | undefined) => n == null ? 'n/a' : Math.round(n).toLocaleString(),
  one: (n: number | null | undefined) => n == null ? 'n/a' : (Math.round(n * 10) / 10).toLocaleString(),
  pct: (n: number | null | undefined) => n == null ? 'n/a' : `${n > 0 ? '+' : ''}${(Math.round(n * 10) / 10).toFixed(1)}%`,
};

function quantile(sorted: number[], q: number) {
  if (!sorted.length) return null;
  const i = (sorted.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}

export function energyCost(rec: { elec: number; gas: number; steam: number }, r = DEFAULTS) {
  return rec.elec * 0.293071 * r.elecRate + rec.gas * 0.01 * r.gasRate + rec.steam * r.steamRate;
}

function titleCase(s: string) { return s.toLowerCase().replace(/(^|[\s\-\/(&.,])([a-z])/g, (m) => m.toUpperCase()).replace(/\b(Llc|Lp|Ii|Iii|Iv|Ymca|Usa|Cta|Cps|Hq)\b/g, (m) => m.toUpperCase()); }

let cache: Promise<Building[]> | null = null;

export function loadBuildings(): Promise<Building[]> {
  if (!cache) cache = loadBenchmarking().then(build).catch((e) => { cache = null; throw e; });
  return cache;
}

export async function getBuilding(id: string) {
  const all = await loadBuildings();
  return all.find((b) => b.id === id || b.civicId === id) || null;
}

function build(rows: BenchmarkingData[]): Building[] {
  const byId = new Map<string, BenchmarkingData[]>();
  for (const r of rows) { const k = r.id || r.address; if (!k) continue; (byId.get(k) || byId.set(k, []).get(k)!).push(r); }

  const pre = Array.from(byId.entries()).map(([id, recs]) => {
    recs.sort((a, b) => (+(a.data_year || 0)) - (+(b.data_year || 0)));
    const history: YearPoint[] = recs.map((r) => ({
      year: +(r.data_year || 0), eui: num(r.site_eui_kbtu_sq_ft), wnEui: num(r.weather_normalized_site_eui_kbtu_sq_ft),
      ghg: num(r.total_ghg_emissions_metric_tons_co2e), star: num(r.energy_star_score), status: r.reporting_status || 'Unknown',
      elec: num(r.electricity_use_kbtu) || 0, gas: num(r.natural_gas_use_kbtu) || 0, steam: num(r.district_steam_use_kbtu) || 0,
      rating: num(r.chicago_energy_rating),
    }));
    const withE = recs.filter((r) => (num(r.site_eui_kbtu_sq_ft) || 0) > 0);
    const latest = withE[withE.length - 1] || recs[recs.length - 1];
    const lastAny = recs[recs.length - 1];
    const eui = num(latest.weather_normalized_site_eui_kbtu_sq_ft) || num(latest.site_eui_kbtu_sq_ft);
    const sqftVals = recs.map((r) => num(r.gross_floor_area_buildings_sq_ft)).filter((x): x is number => !!x && x > 0);
    return {
      id, latest, history, eui: eui && eui > 0 && eui < 1000 ? eui : null, lastAny,
      sqft: num(latest.gross_floor_area_buildings_sq_ft) || sqftVals[sqftVals.length - 1] || 0,
      type: (latest.primary_property_type || lastAny.primary_property_type || 'Unknown').trim(),
      city: latest.city || 'chicago',
    };
  });

  // Peer groups by city and property type (at least 10 buildings with energy data), else the whole city.
  const groups = new Map<string, number[]>();
  const cityAll = new Map<string, number[]>();
  for (const p of pre) if (p.eui) { const k = p.city + '|' + p.type; (groups.get(k) || groups.set(k, []).get(k)!).push(p.eui); (cityAll.get(p.city) || cityAll.set(p.city, []).get(p.city)!).push(p.eui); }
  groups.forEach((v) => v.sort((a, b) => a - b)); cityAll.forEach((v) => v.sort((a, b) => a - b));
  const below = (arr: number[], x: number) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < x) lo = m + 1; else hi = m; } return lo; };

  return pre.map((p) => {
    const L = p.latest, A = p.lastAny;
    const own = groups.get(p.city + '|' + p.type);
    const all = cityAll.get(p.city) || [];
    const cityName = CITY_NAMES[p.city] || 'Chicago';
    const usePeers = own && own.length >= 10 ? own : all;
    const peerGroup = own && own.length >= 10 ? `${p.type}, ${cityName}` : `All benchmarked buildings, ${cityName}`;
    const peerMedian = quantile(usePeers, 0.5), peerP25 = quantile(usePeers, 0.25);
    const percentile = p.eui && usePeers.length ? Math.round((below(usePeers, p.eui) / usePeers.length) * 100) : null;

    // Trend: least-squares slope of EUI over the last five reported years.
    const pts = p.history.filter((h) => (h.wnEui || h.eui)).slice(-5).map((h) => [h.year, (h.wnEui || h.eui)!] as const);
    let trendPct: number | null = null;
    if (pts.length >= 3) {
      const mx = pts.reduce((s, q) => s + q[0], 0) / pts.length, my = pts.reduce((s, q) => s + q[1], 0) / pts.length;
      const slope = pts.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0) / pts.reduce((s, q) => s + (q[0] - mx) ** 2, 0);
      trendPct = my > 0 ? (slope / my) * 100 : null;
    }
    const star = num(L.energy_star_score);
    const yearBuilt = num(L.year_built) || num(A.year_built);
    const reportedYears = p.history.filter((h) => (h.eui || 0) > 0).length;
    const latestRec = p.history.find((h) => h.year === +(L.data_year || 0));
    const annualCost = latestRec && (latestRec.elec + latestRec.gas + latestRec.steam) > 0 ? energyCost(latestRec, ratesFor(p.city)) : null;

    // ---- Transparent opportunity score (0-100). Each signal says why it scored. ----
    const signals: Signal[] = [];
    const gapPts = percentile == null ? 0 : Math.max(0, Math.min(35, ((percentile - 40) / 60) * 35));
    signals.push({ key: 'gap', label: 'Performance gap vs peers', max: 35, points: Math.round(gapPts), available: percentile != null,
      evidence: percentile == null ? 'No energy use reported, so no peer comparison.' : `Uses more energy per sq ft than ${percentile}% of ${usePeers.length.toLocaleString()} peers (${peerGroup}). EUI ${fmt.one(p.eui)} vs median ${fmt.one(peerMedian)} kBtu/sq ft.` });
    const sizePts = p.sqft > 0 ? Math.max(0, Math.min(20, (Math.log10(p.sqft) - Math.log10(50000)) / (Math.log10(1500000) - Math.log10(50000)) * 20)) : 0;
    signals.push({ key: 'size', label: 'Scale of energy spend', max: 20, points: Math.round(sizePts), available: p.sqft > 0,
      evidence: p.sqft > 0 ? `${fmt.int(p.sqft)} sq ft${annualCost ? `, about ${fmt.money(annualCost)} a year in energy at typical rates (modeled)` : ''}. Bigger spend means a bigger dollar opportunity per fix.` : 'Floor area not reported.' });
    const trendPts = trendPct == null ? 0 : Math.max(0, Math.min(15, trendPct * 3));
    signals.push({ key: 'trend', label: 'Recent trend', max: 15, points: Math.round(trendPts), available: trendPct != null,
      evidence: trendPct == null ? 'Fewer than 3 reported years, so no trend.' : `Weather-normalized EUI changed ${fmt.pct(trendPct)} a year over the last ${pts.length} reported years (${pts[0][0]} to ${pts[pts.length - 1][0]}). 2020 and 2021 may reflect lower occupancy.` });
    const starPts = star == null ? 0 : Math.max(0, Math.min(15, ((60 - star) / 60) * 15));
    signals.push({ key: 'star', label: 'ENERGY STAR score', max: 15, points: Math.round(starPts), available: star != null,
      evidence: star == null ? 'No ENERGY STAR score reported (not every type can be scored).' : `Score ${star} of 100. 50 is the national median for this type; 75+ can certify.` });
    const agePts = yearBuilt ? (yearBuilt < 1950 ? 15 : yearBuilt < 1980 ? 11 : yearBuilt < 2000 ? 6 : 2) : 0;
    signals.push({ key: 'age', label: 'Building age', max: 15, points: agePts, available: !!yearBuilt,
      evidence: yearBuilt ? `Built ${yearBuilt}. Older systems and envelopes are more likely to have had no deep upgrade, but check permits before assuming.` : 'Year built not reported.' });
    const score = Math.round(signals.reduce((s, x) => s + x.points, 0));

    // ---- Data completeness and confidence ----
    const completeness = [
      { field: 'Energy use reported', ok: reportedYears > 0, note: reportedYears ? `${reportedYears} of ${p.history.length} years` : 'Never reported energy' },
      { field: 'Floor area', ok: p.sqft > 0, note: p.sqft ? `${fmt.int(p.sqft)} sq ft` : 'Missing' },
      { field: 'Year built', ok: !!yearBuilt, note: yearBuilt ? String(yearBuilt) : 'Missing' },
      { field: 'Weather-normalized EUI', ok: !!num(L.weather_normalized_site_eui_kbtu_sq_ft), note: num(L.weather_normalized_site_eui_kbtu_sq_ft) ? 'Available' : 'Missing, raw EUI used' },
      { field: 'ENERGY STAR score', ok: star != null, note: star != null ? String(star) : 'Not reported' },
      { field: 'Fuel split (electric, gas, steam)', ok: !!latestRec && (latestRec.elec + latestRec.gas + latestRec.steam) > 0, note: latestRec && latestRec.elec ? 'Available' : 'Missing' },
      { field: 'Location', ok: !!num(L.latitude || A.latitude), note: num(L.latitude || A.latitude) ? 'Geocoded' : 'Missing' },
      { field: 'Latest year reported', ok: (A.reporting_status || '').toLowerCase().includes('submitted') && +(A.data_year || 0) >= 2022, note: `${A.data_year}: ${A.reporting_status || 'Unknown'}` },
      { field: 'Utility bills or interval data', ok: false, note: 'Private. Needs the owner to share.' },
    ];
    const completenessPct = Math.round((completeness.filter((c) => c.ok).length / completeness.length) * 100);
    const why: string[] = [];
    let c = 0;
    if (reportedYears >= 3) c++; else why.push('Fewer than 3 years of reported energy');
    if (own && own.length >= 30) c++; else why.push(`Small peer group (${usePeers.length})`);
    if (num(L.weather_normalized_site_eui_kbtu_sq_ft)) c++; else why.push('No weather-normalized EUI');
    if (star != null) c++; else why.push('No ENERGY STAR score');
    why.push('Public data only, no bills');
    const confidence = !p.eui ? 'Low' : c >= 4 ? 'High' : c >= 2 ? 'Medium' : 'Low';

    // ---- What to investigate (categories, not conclusions) ----
    const cats: string[] = [];
    if (latestRec) {
      const tot = latestRec.elec + latestRec.gas + latestRec.steam;
      if (tot > 0 && (latestRec.gas + latestRec.steam) / tot > 0.5) cats.push('Heating plant and controls', 'Envelope and air sealing');
      if (tot > 0 && latestRec.elec / tot > 0.5) cats.push('Lighting and plug loads', 'HVAC fans, pumps and controls');
    }
    if (yearBuilt && yearBuilt < 1980) cats.push('Windows and insulation');
    if (trendPct != null && trendPct > 3) cats.push('Recommissioning (drift since last tune-up)');
    if (!cats.length) cats.push('Retro-commissioning');
    const steps: string[] = [];
    if (!p.eui) steps.push('Ask the owner for 12 months of utility bills. The city record has no usable energy data.');
    else {
      if (percentile != null && percentile >= 60) steps.push('Confirm the gap with 12 months of bills or utility interval data before scoping any project.');
      steps.push(p.city === 'chicago' ? 'Check City permits for recent HVAC, envelope or lighting work (Sources tab).' : 'Check the city\'s permit records for recent HVAC, envelope or lighting work.');
      if (score >= 55) steps.push('Book a walkthrough (ASHRAE Level 1) to turn signals into a project list.');
      steps.push('Run the financial scenario with the owner\'s actual rates.');
    }

    return {
      id: p.id, civicId: p.city === 'chicago' ? `CIV-CHI-${p.id}` : `CIV-${p.city.toUpperCase()}-${p.id.replace(p.city + '-', '')}`, city: p.city, cityName,
      name: (p.city === 'chicago' ? titleCase : (x: string) => x)((L.property_name || A.property_name || L.address || 'Unnamed building').trim()),
      address: (p.city === 'chicago' ? titleCase : (x: string) => x)((L.address || A.address || '').trim()), zip: (L.zip_code || A.zip_code || '').slice(0, 5),
      area: (p.city === 'chicago' ? titleCase : (x: string) => x)((L.community_area || A.community_area || '').trim()), type: p.type,
      sqft: p.sqft, yearBuilt, lat: num(L.latitude || A.latitude), lon: num(L.longitude || A.longitude),
      latest: L, latestYear: +(L.data_year || 0), reportedYears, history: p.history,
      eui: p.eui, star, ghg: num(L.total_ghg_emissions_metric_tons_co2e), rating: num(L.chicago_energy_rating),
      status: `${A.data_year}: ${A.reporting_status || 'Unknown'}`,
      peerMedian, peerP25, peerCount: usePeers.length, peerGroup, percentile, trendPct,
      score, signals, confidence, confidenceWhy: why, completeness, completenessPct,
      annualCost, categories: Array.from(new Set(cats)), nextSteps: steps,
    } as Building;
  });
}

// ---------------- Financial scenarios (modeled) ----------------
export interface FinInputs { elecRate: number; gasRate: number; steamRate: number; costPerSqFt: number; discount: number; years: number; incentivePct: number; savingsPct: number }

export function suggestedSavingsPct(b: Building) {
  if (!b.eui || !b.peerMedian) return 10;
  const gap = (b.eui - b.peerMedian) / b.eui;
  return Math.round(Math.max(8, Math.min(30, gap * 100)));
}

export const suggestedCost = (b: Building) => Math.round(suggestedSavingsPct(b) * 0.25 * 100) / 100;

export function scenario(b: Building, i: FinInputs) {
  const rec = b.history.find((h) => h.year === b.latestYear) || { elec: 0, gas: 0, steam: 0 };
  const cost = energyCost(rec, i);
  const savings = cost * (i.savingsPct / 100);
  const capex = b.sqft * i.costPerSqFt;
  const net = capex * (1 - i.incentivePct / 100);
  const payback = savings > 0 ? net / savings : Infinity;
  let npv = -net;
  for (let y = 1; y <= i.years; y++) npv += savings / Math.pow(1 + i.discount, y);
  const roi = net > 0 ? ((savings * i.years - net) / net) * 100 : 0;
  const ghgCut = b.ghg ? b.ghg * (i.savingsPct / 100) : null;
  return { cost, savings, capex, net, payback, npv, roi, ghgCut };
}

// ---------------- Search helpers ----------------
export function matches(b: Building, q: string) {
  if (!q) return true;
  const s = q.toLowerCase();
  return b.name.toLowerCase().includes(s) || b.address.toLowerCase().includes(s) || b.zip.startsWith(s) || b.id === s || b.area.toLowerCase().includes(s);
}

export function toCsv(rows: Building[]) {
  const head = ['civic_id', 'city_id', 'name', 'address', 'zip', 'community_area', 'type', 'sq_ft', 'year_built', 'latest_year', 'site_eui', 'peer_median_eui', 'peer_percentile', 'trend_pct_per_year', 'energy_star', 'ghg_tco2e', 'opportunity_score', 'confidence', 'data_completeness_pct', 'modeled_annual_cost_usd'];
  const esc = (v: any) => { const t = v == null ? '' : String(v); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const lines = rows.map((b) => [b.civicId, b.id, b.name, b.address, b.zip, b.area, b.type, Math.round(b.sqft), b.yearBuilt, b.latestYear, b.eui?.toFixed(1), b.peerMedian?.toFixed(1), b.percentile, b.trendPct?.toFixed(1), b.star, b.ghg, b.score, b.confidence, b.completenessPct, b.annualCost ? Math.round(b.annualCost) : ''].map(esc).join(','));
  return [head.join(','), ...lines].join('\n');
}

export function download(name: string, text: string, type = 'text/csv') {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

// Open a building in the existing dashboard (it reads the raw city record).
export function openDashboard(b: Building) {
  try { sessionStorage.setItem('civic:building', JSON.stringify(b.latest)); } catch { /* storage off */ }
}

export const scoreBand = (s: number) => s >= 60 ? 'High' : s >= 40 ? 'Medium' : 'Low';

// ---------------- Scoring lenses by customer segment ----------------
// Same five public signals, weighted for the work each customer does.
export type Lens = 'balanced' | 'consultant' | 'retrofit' | 'investor';
export const LENSES: Record<Lens, { label: string; note: string; w: Record<string, number> }> = {
  balanced: { label: 'Balanced', note: 'Civic default', w: { gap: 1, size: 1, trend: 1, star: 1, age: 1 } },
  consultant: { label: 'Energy consultant', note: 'Gap and trend first: what to audit', w: { gap: 1.4, size: 0.8, trend: 1.3, star: 1.1, age: 0.6 } },
  retrofit: { label: 'ESCO and retrofit', note: 'Spend and age first: project size', w: { gap: 1.2, size: 1.6, trend: 0.6, star: 0.8, age: 1.3 } },
  investor: { label: 'Investor', note: 'Trend and peer gap first: operating risk', w: { gap: 1.3, size: 0.6, trend: 1.6, star: 1.0, age: 0.8 } },
};
export function lensScore(b: Building, lens: Lens = 'balanced') {
  if (lens === 'balanced') return b.score;
  const w = LENSES[lens].w;
  let got = 0, max = 0;
  for (const s of b.signals) { got += s.points * (w[s.key] ?? 1); max += s.max * (w[s.key] ?? 1); }
  return Math.round((got / max) * 100);
}

// ---------------- Fixes: quick wins and capital projects ----------------
// Cited figures come from the sources named on each measure. Everything else is a Civic assumption,
// labeled as such. Savings do not add up across measures: they overlap.
export interface Source { label: string; url: string }
export const SOURCES = {
  lbnlCx: { label: 'Berkeley Lab, Building Commissioning (Mills, 2009)', url: 'https://cx.lbl.gov/2009-assessment.html' },
  lbnlCx2020: { label: 'Berkeley Lab, commissioning costs and savings across 1,500 buildings (Crowe et al.)', url: 'https://escholarship.org/uc/item/59f632fx' },
  esWaste: { label: 'ENERGY STAR, small and medium offices', url: 'https://energystar.gov/buildings/resources-audience/small-medium-offices' },
  esLight: { label: 'ENERGY STAR, Upgrade Your Lighting', url: 'https://www.energystar.gov/buildings/save-energy-commercial-buildings/ways-save/upgrade-lighting' },
  doeLed: { label: 'DOE Better Buildings, lighting and electrical', url: 'https://betterbuildingssolutioncenter.energy.gov/alliance/technology-solution/lighting-electrical' },
} satisfies Record<string, Source>;

export type Lane = 'quick' | 'capital';
export interface Measure {
  key: string; name: string; system: string; lane: Lane;
  // savings as a share of one cost pool, low and high
  pool: 'all' | 'elec' | 'heat'; save: [number, number];
  cost: [number, number]; // $ per sq ft, low and high
  basis: 'cited' | 'assumption'; sources: Source[]; why: string;
  applies: (b: Building, mix: { elec: number; heat: number }) => boolean;
}

export const MEASURES: Measure[] = [
  { key: 'rcx', name: 'Retro-commissioning', system: 'controls', lane: 'quick', pool: 'all', save: [0.05, 0.16], cost: [0.3, 0.6], basis: 'cited', sources: [SOURCES.lbnlCx, SOURCES.lbnlCx2020],
    why: 'Re-tune schedules, setpoints and controls that drift over time. Berkeley Lab found median whole-building savings of 16% for existing buildings at a median cost of $0.30 per sq ft (2009 dollars); a later study of 1,500 buildings found lower medians for some project types. The upper cost of $0.60 is a Civic allowance for current prices.',
    applies: (b) => b.eui != null },
  { key: 'led', name: 'LED lighting and controls', system: 'lighting', lane: 'quick', pool: 'elec', save: [0.034, 0.10], cost: [0.5, 1.0], basis: 'cited', sources: [SOURCES.esLight, SOURCES.doeLed],
    why: 'Lighting is about 17% of electricity in U.S. commercial buildings (ENERGY STAR), and fluorescent-to-LED retrofits save 20% to 60% of lighting energy (DOE). That is roughly 3% to 10% of the electric bill. Cost per sq ft is a Civic assumption.',
    applies: (b, m) => b.eui != null && m.elec > 0 },
  { key: 'vfd', name: 'Fan and pump drives (VFDs)', system: 'hvac', lane: 'capital', pool: 'elec', save: [0.05, 0.15], cost: [1.5, 3.5], basis: 'assumption', sources: [],
    why: 'Variable-speed drives on supply fans and pumps. Suggested for electricity-heavy buildings. Savings and cost are Civic assumptions until a walkthrough.',
    applies: (b, m) => b.eui != null && m.elec >= 0.5 },
  { key: 'heat', name: 'Heating plant and hot water', system: 'heating', lane: 'capital', pool: 'heat', save: [0.10, 0.20], cost: [4, 8], basis: 'assumption', sources: [],
    why: 'Boiler or steam system upgrade, controls and pipe insulation. Suggested where gas or steam is over half of energy use. Savings and cost are Civic assumptions until a walkthrough.',
    applies: (b, m) => b.eui != null && m.heat >= 0.5 },
  { key: 'env', name: 'Envelope, windows and air sealing', system: 'envelope', lane: 'capital', pool: 'heat', save: [0.05, 0.15], cost: [8, 20], basis: 'assumption', sources: [],
    why: 'Air sealing, roof insulation and window upgrades. Suggested for buildings built before 1980 that heat with gas or steam. Savings and cost are Civic assumptions until a walkthrough.',
    applies: (b, m) => b.eui != null && !!b.yearBuilt && b.yearBuilt < 1980 && m.heat >= 0.35 },
];

export function mixOf(b: Building) {
  const r = b.history.find((h) => h.year === b.latestYear);
  if (!r) return { elec: 0, heat: 0, elecCost: 0, heatCost: 0 };
  const elecCost = r.elec * 0.293071 * DEFAULTS.elecRate, heatCost = r.gas * 0.01 * DEFAULTS.gasRate + r.steam * DEFAULTS.steamRate;
  const tot = r.elec + r.gas + r.steam;
  return { elec: tot ? r.elec / tot : 0, heat: tot ? (r.gas + r.steam) / tot : 0, elecCost, heatCost };
}

export function measuresFor(b: Building) {
  const m = mixOf(b);
  return MEASURES.filter((x) => x.applies(b, m)).map((x) => {
    const pool = x.pool === 'all' ? m.elecCost + m.heatCost : x.pool === 'elec' ? m.elecCost : m.heatCost;
    const sav: [number, number] = [pool * x.save[0], pool * x.save[1]];
    const cost: [number, number] = [b.sqft * x.cost[0], b.sqft * x.cost[1]];
    const pay: [number, number] = [sav[1] > 0 ? cost[0] / sav[1] : Infinity, sav[0] > 0 ? cost[1] / sav[0] : Infinity];
    return { ...x, sav, costUsd: cost, pay };
  });
}

// The six building systems on the Upgrades page, and how each is spotted in the City data.
export const SYSTEMS: { key: string; n: string; name: string; stamp: string; signs: string; test: (b: Building) => boolean }[] = [
  { key: 'controls', n: '01', name: 'Controls and commissioning', stamp: 'Settings', signs: 'Energy use per sq ft rising more than 3% a year, or well above similar buildings.', test: (b) => b.eui != null && ((b.trendPct ?? 0) > 3 || (b.percentile ?? 0) >= 75) },
  { key: 'lighting', n: '02', name: 'Lighting and plug loads', stamp: 'Lightbulb', signs: 'Electricity is more than half of energy use and use per sq ft is above the peer median.', test: (b) => { const m = mixOf(b); return m.elec >= 0.5 && (b.percentile ?? 0) >= 50; } },
  { key: 'hvac', n: '03', name: 'Ventilation and cooling', stamp: 'Fan', signs: 'Electricity-heavy and in the top third of similar buildings for energy per sq ft.', test: (b) => { const m = mixOf(b); return m.elec >= 0.5 && (b.percentile ?? 0) >= 67; } },
  { key: 'heating', n: '04', name: 'Heating and hot water', stamp: 'Flame', signs: 'Gas or district steam is more than half of energy use, and use per sq ft is above the median.', test: (b) => { const m = mixOf(b); return m.heat >= 0.5 && (b.percentile ?? 0) >= 50; } },
  { key: 'envelope', n: '05', name: 'Envelope and windows', stamp: 'Home', signs: 'Built before 1980 and heats mostly with gas or steam.', test: (b) => { const m = mixOf(b); return !!b.yearBuilt && b.yearBuilt < 1980 && m.heat >= 0.5; } },
  { key: 'monitoring', n: '06', name: 'Monitoring and verification', stamp: 'LineChart', signs: 'Large energy spend with gaps in the record: no ENERGY STAR score or a missing recent year.', test: (b) => (b.annualCost || 0) > 250000 && b.completenessPct < 80 },
];
