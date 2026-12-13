import type { BenchmarkingData } from './chicagoData';

// Full Chicago Energy Benchmarking dataset (data.cityofchicago.org, xq83-jr8c),
// bundled with the site so search and comparisons work without live API calls.
let cache: Promise<BenchmarkingData[]> | null = null;

export function loadBenchmarking(): Promise<BenchmarkingData[]> {
  if (!cache) {
    cache = fetch('./data/benchmarking.json')
      .then(r => r.json())
      .then((rows: (string | null)[][]) => {
        const [fields, ...data] = rows as string[][];
        return data.map(row => {
          const o: any = {};
          fields.forEach((f, i) => { if (row[i] != null) o[f] = String(row[i]); });
          if (o.latitude && o.longitude) o.location = { latitude: o.latitude, longitude: o.longitude };
          return o as BenchmarkingData;
        });
      })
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
