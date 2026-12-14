import type { BenchmarkingData } from './chicagoData';

// Full Chicago Energy Benchmarking dataset (data.cityofchicago.org, xq83-jr8c),
// bundled with the site so search and comparisons work without live API calls.
let cache: Promise<BenchmarkingData[]> | null = null;
let chiCache: Promise<BenchmarkingData[]> | null = null;

/* Chicago only: the City of Chicago dataset, every year since 2014. */
export function loadChicago(): Promise<BenchmarkingData[]> {
  if (!chiCache) {
    chiCache = fetch('./data/benchmarking.json')
      .then(r => r.json())
      .then((rows: (string | null)[][]) => {
        const [fields, ...data] = rows as string[][];
        return data.map(row => {
          const o: any = { city: 'chicago' };
          fields.forEach((f, i) => { if (row[i] != null) o[f] = String(row[i]); });
          if (o.latitude && o.longitude) o.location = { latitude: o.latitude, longitude: o.longitude };
          return o as BenchmarkingData;
        });
      })
      .catch(err => { chiCache = null; throw err; });
  }
  return chiCache;
}

/* The other cities' public data, written by scripts/fetch_cities.py: latest year per building.
   Converted to the same record shape so every tool works the same in every city. */
const OTHER = ['nyc', 'boston', 'wa', 'denver', 'dc'] as const;
const CITY_LABEL: Record<string, string> = { nyc: 'New York', boston: 'Boston', wa: 'Seattle', denver: 'Denver', dc: 'Washington, DC' };
const FACTORS: Record<string, [number, number, number, number]> = { nyc: [0.000288962, 0.00005311, 0.00007421, 0.00004493], boston: [0.000239, 0.00005311, 0.00007421, 0.0000664] };
export function loadCityRows(city: string): Promise<BenchmarkingData[]> {
  return fetch(`./data/cities/${city}.json`).then((r) => { if (!r.ok) throw new Error(city); return r.json(); }).then((f: { rows: any[][] }) => {
    const seen = new Set<string>();
    return f.rows.map((r, i) => {
      const [name, address, zip, type, sqft, kwh, therms, oilGal, steam, year, star, extra, lat, lon, area] = r;
      let id = `${city}-${String(address || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
      if (seen.has(id)) id += '-' + i; seen.add(id);
      const elec = kwh * 3.412, gas = therms * 100, oil = oilGal * 138.5;
      const site = sqft > 0 ? (elec + gas + oil + steam) / sqft : 0;
      const src = sqft > 0 ? (elec * 2.8 + gas * 1.05 + oil * 1.01 + steam * 1.2) / sqft : 0;
      const f = FACTORS[city];
      const ghg = f ? kwh * f[0] + gas * f[1] + oil * f[2] + steam * f[3] : 0;
      const o: any = {
        city, id, row_id: id, property_name: name, address, zip_code: zip, community_area: area || CITY_LABEL[city], primary_property_type: type,
        gross_floor_area_buildings_sq_ft: String(sqft), energy_star_score: star ? String(star) : undefined,
        electricity_use_kbtu: String(Math.round(elec)), natural_gas_use_kbtu: String(Math.round(gas)), district_steam_use_kbtu: steam ? String(steam) : undefined,
        site_eui_kbtu_sq_ft: site ? site.toFixed(1) : '', source_eui_kbtu_sq_ft: src ? src.toFixed(1) : '',
        total_ghg_emissions_metric_tons_co2e: ghg ? ghg.toFixed(1) : '', data_year: String(year || ''), reporting_status: 'Submitted',
        year_built: '', latitude: lat ? String(lat) : undefined, longitude: lon ? String(lon) : undefined,
        oil_kbtu: oil ? String(Math.round(oil)) : undefined,
      };
      if (Array.isArray(extra)) { o.target_eui = extra[0]; o.target_eui_2 = extra[1]; }
      if (o.latitude) o.location = { latitude: o.latitude, longitude: o.longitude };
      return o as BenchmarkingData;
    });
  });
}

/* Every city. Chicago keeps its full history; the others carry their latest reported year. */
export function loadBenchmarking(): Promise<BenchmarkingData[]> {
  if (!cache) {
    cache = Promise.all([loadChicago(), ...OTHER.map((c) => loadCityRows(c).catch(() => [] as BenchmarkingData[]))])
      .then((parts) => parts.flat())
      .catch(err => { cache = null; throw err; });
  }
  return cache;
}

const hasEnergy = (b: BenchmarkingData) => !!b.site_eui_kbtu_sq_ft && parseFloat(b.site_eui_kbtu_sq_ft) > 0;

// One record per building: the most recent year with reported energy data,
// or the most recent year at all when none was ever reported.
export function latestPerBuilding(rows: BenchmarkingData[]): BenchmarkingData[] {
  const best = new Map<string, BenchmarkingData>();
  for (const b of rows) {
    const key = b.id || b.address;
    const cur = best.get(key);
    if (!cur) { best.set(key, b); continue; }
    const by = parseInt(b.data_year || '0'), cy = parseInt(cur.data_year || '0');
    const be = hasEnergy(b), ce = hasEnergy(cur);
    if ((be && !ce) || (be === ce && by > cy)) best.set(key, b);
  }
  return Array.from(best.values());
}

export async function getBuildingHistory(id: string): Promise<BenchmarkingData[]> {
  const all = await loadBenchmarking();
  return all.filter(b => b.id === id).sort((a, b) => parseInt(a.data_year || '0') - parseInt(b.data_year || '0'));
}

export function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371000, toRad = (x: number) => x * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
