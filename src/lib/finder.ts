/* One search box over every database Civic reads:
   1. the person's own saved compliance buildings,
   2. each city's public benchmarking data, bundled with the site by scripts/fetch_cities.py
      (New York, Boston, Washington State via Seattle, Denver, DC) plus Chicago's 3,852 buildings.
   A hit carries floor area, energy use and, where the city publishes them, targets, ready to fill the fine checker. */
import { CBuilding, CityId, cityById } from './cities';
import { listRecords } from './backend';
import { loadBuildings, matches } from './intel';

export interface Hit { key: string; source: string; city: CityId; label: string; sub: string; year?: string; fill: Partial<CBuilding> }

const n = (v: any) => { const x = parseFloat(String(v ?? '')); return Number.isFinite(x) ? x : 0; };
const KWH = 3.412, THERM = 100;

/* Map each city's published property type to the type keys its law uses. */
export const TYPE: Record<string, (t: string) => string> = {
  nyc: (t) => /multifamily|residence hall|senior/i.test(t) ? 'R-2' : /hotel/i.test(t) ? 'R-1' : /retail|store|supermarket|mall|food sales/i.test(t) ? 'M'
    : /k-12|school|college|education/i.test(t) ? 'E' : /hospital|laboratory|surgical/i.test(t) ? 'H' : /warehouse|storage|parking|distribution/i.test(t) ? 'S'
    : /assisted|nursing|residential care/i.test(t) ? 'I-1' : /worship|entertainment|fitness|museum|library|performing|social|assembly/i.test(t) ? 'A' : /manufactur|industrial/i.test(t) ? 'F' : 'B',
  boston: (t) => /multifamily/i.test(t) ? 'multifamily' : /office/i.test(t) ? 'office' : /retail|store|mall|supermarket|grocery/i.test(t) ? 'retail' : /hotel|lodging/i.test(t) ? 'lodging'
    : /k-12|pre-school|education/i.test(t) ? 'education' : /college|residence hall|dormitory/i.test(t) ? 'college' : /hospital|medical|outpatient|senior|nursing|urgent/i.test(t) ? 'healthcare'
    : /restaurant|food/i.test(t) ? 'food' : /laboratory/i.test(t) ? 'lab' : /manufactur|industrial/i.test(t) ? 'industrial' : /warehouse|storage|distribution/i.test(t) ? 'storage'
    : /worship|museum|performing|social|fitness|entertainment|library|convention/i.test(t) ? 'assembly' : 'services',
  wa: (t) => /office/i.test(t) ? 'office' : /retail|store|mall|supermarket/i.test(t) ? 'retail' : /hotel/i.test(t) ? 'hotel' : /school|college/i.test(t) ? 'school' : /warehouse|storage|distribution/i.test(t) ? 'warehouse' : 'other',
  denver: (t) => /multifamily/i.test(t) ? 'multifamily' : /office/i.test(t) ? 'office' : /retail|store|mall/i.test(t) ? 'retail' : /hotel/i.test(t) ? 'hotel' : 'other',
  dc: (t) => /multifamily/i.test(t) ? 'multifamily' : /office/i.test(t) ? 'office' : /hotel/i.test(t) ? 'hotel' : 'other',
};

export const PUBLIC_CITIES: CityId[] = ['nyc', 'boston', 'wa', 'denver', 'dc'];
export const SOURCE_NAME: Record<string, string> = { nyc: 'New York public data', boston: 'Boston public data', wa: 'Seattle public data (Washington State)', denver: 'Denver public data', dc: 'Washington, DC public data', chicago: 'Chicago city data' };

interface CityFile { source: string; url: string; asOf: string; cols: string[]; rows: any[][] }
const files = new Map<string, Promise<CityFile & { hay: string[] }>>();
function loadCity(id: string) {
  if (!files.has(id)) {
    files.set(id, fetch(`./data/cities/${id}.json`).then((r) => { if (!r.ok) throw new Error(id + ' ' + r.status); return r.json(); })
      .then((f: CityFile) => ({ ...f, hay: f.rows.map((r) => `${r[0]} ${r[1]} ${r[2]}`.toLowerCase()) }))
      .catch((e) => { files.delete(id); throw e; }));
  }
  return files.get(id)!;
}

export async function searchCity(id: CityId, q: string): Promise<Hit[]> {
  const f = await loadCity(id);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const out: { r: any[]; s: number }[] = [];
  for (let i = 0; i < f.rows.length && out.length < 200; i++) {
    const h = f.hay[i];
    if (words.every((w) => h.includes(w))) out.push({ r: f.rows[i], s: (h.startsWith(words[0]) ? 0 : 1) + (String(f.rows[i][0]).toLowerCase().startsWith(words[0]) ? 0 : 1) });
  }
  out.sort((a, b) => a.s - b.s || b.r[4] - a.r[4]);
  const city = cityById(id)!;
  return out.slice(0, 6).map(({ r }) => {
    const [name, address, zip, type, sqft, kwh, therms, oilGal, steamKbtu, year, star, extra] = r;
    const fill: Partial<CBuilding> = { name, address, city: id, type: TYPE[id](type || ''), sqft, kwh, therms, oilGal, steamKbtu };
    if (id === 'denver' && Array.isArray(extra)) { fill.targetEui = extra[0] || undefined; fill.targetEui2 = extra[1] || undefined; }
    if (id === 'dc' && star) fill.score = star;
    return { key: `${id}-${name}-${address}`, source: SOURCE_NAME[id], city: id, label: name, sub: `${address}${zip ? ' ' + zip : ''} · ${Math.round(sqft).toLocaleString()} sq ft · ${type || city.types[0].label}`, year: String(year || ''), fill };
  });
}

export async function searchSaved(q: string): Promise<Hit[]> {
  try {
    const rows = (await listRecords('compliance')) as any as CBuilding[];
    const s = q.toLowerCase();
    return rows.filter((b) => `${b.name} ${b.address || ''}`.toLowerCase().includes(s)).slice(0, 5).map((b) => ({
      key: 'saved-' + b.id, source: 'Your buildings', city: b.city, label: b.name, sub: `${b.address || cityById(b.city)?.name || ''} · ${b.sqft.toLocaleString()} sq ft`,
      fill: { name: b.name, address: b.address, city: b.city, type: b.type, sqft: b.sqft, kwh: b.kwh, therms: b.therms, oilGal: b.oilGal, steamKbtu: b.steamKbtu, targetEui: b.targetEui, targetEui2: b.targetEui2, score: b.score, standard: b.standard, reductionPct: b.reductionPct },
    }));
  } catch { return []; }
}

export async function searchChicago(q: string): Promise<Hit[]> {
  const all = await loadBuildings();
  return all.filter((b) => matches(b, q)).slice(0, 6).map((b) => {
    const r: any = b.latest || {};
    return {
      key: 'chi-' + b.id, source: SOURCE_NAME.chicago, city: 'chicago' as CityId, label: b.name || b.address, sub: `${b.address} · ${Math.round(b.sqft).toLocaleString()} sq ft · ${b.type}`, year: String(r.data_year || b.latestYear || ''),
      fill: { name: b.name || b.address, address: b.address, city: 'chicago' as CityId, type: /multifamily|residence|apartment/i.test(b.type) ? 'multifamily' : /office/i.test(b.type) ? 'office' : 'other', sqft: Math.round(b.sqft), kwh: Math.round(n(r.electricity_use_kbtu) / KWH), therms: Math.round(n(r.natural_gas_use_kbtu) / THERM), oilGal: 0, steamKbtu: Math.round(n(r.district_steam_use_kbtu)) },
    };
  });
}

/* Every source, as [source label, search function], in the order to show them. The city the form is set to comes first. */
export function sourcesFor(prefer?: CityId): [string, (q: string) => Promise<Hit[]>][] {
  const cities: CityId[] = [...PUBLIC_CITIES, 'chicago'];
  const ordered = prefer ? [prefer, ...cities.filter((c) => c !== prefer)] : cities;
  return [['Your buildings', searchSaved], ...ordered.filter((c) => c !== 'stl').map((c) => [SOURCE_NAME[c], (q: string) => (c === 'chicago' ? searchChicago(q) : searchCity(c, q))] as [string, (q: string) => Promise<Hit[]>])];
}
