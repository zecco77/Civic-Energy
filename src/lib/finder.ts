/* One search box over every database Civic can read:
   1. the person's own saved compliance buildings,
   2. every benchmarked Chicago building (bundled with the site),
   3. New York's public Local Law 84 benchmarking data (live, from NYC Open Data).
   A hit carries the building's floor area and energy use, ready to fill the fine checker. */
import { CBuilding, CityId } from './cities';
import { listRecords } from './backend';
import { loadBuildings, matches } from './intel';

export type HitSource = 'Your buildings' | 'Chicago city data' | 'New York public data';
export interface Hit { key: string; source: HitSource; label: string; sub: string; year?: string; fill: Partial<CBuilding> }

const n = (v: any) => { const x = parseFloat(String(v ?? '')); return Number.isFinite(x) ? x : 0; };
const KWH = 3.412, THERM = 100, OIL = 138.5;

function chicagoType(t: string) { return /multifamily|residence|apartment/i.test(t) ? 'multifamily' : /office/i.test(t) ? 'office' : 'other'; }
function nycType(t: string) {
  if (/multifamily|residence hall|senior/i.test(t)) return 'R-2';
  if (/hotel/i.test(t)) return 'R-1';
  if (/retail|store|supermarket|mall/i.test(t)) return 'M';
  if (/school|college|education/i.test(t)) return 'E';
  if (/hospital|laboratory|medical/i.test(t)) return 'H';
  if (/warehouse|storage|parking/i.test(t)) return 'S';
  if (/assisted|nursing/i.test(t)) return 'I-1';
  if (/worship|entertainment|fitness|museum|library|performing/i.test(t)) return 'A';
  if (/manufactur|industrial/i.test(t)) return 'F';
  return 'B';
}

export async function searchSaved(q: string): Promise<Hit[]> {
  try {
    const rows = (await listRecords('compliance')) as any as CBuilding[];
    const s = q.toLowerCase();
    return rows.filter((b) => `${b.name} ${b.address || ''}`.toLowerCase().includes(s)).slice(0, 5).map((b) => ({
      key: 'saved-' + b.id, source: 'Your buildings', label: b.name, sub: `${b.address || ''} · ${b.sqft.toLocaleString()} sq ft`,
      fill: { name: b.name, address: b.address, city: b.city, type: b.type, sqft: b.sqft, kwh: b.kwh, therms: b.therms, oilGal: b.oilGal, steamKbtu: b.steamKbtu, targetEui: b.targetEui, targetEui2: b.targetEui2, score: b.score, standard: b.standard, reductionPct: b.reductionPct },
    }));
  } catch { return []; }
}

export async function searchChicago(q: string): Promise<Hit[]> {
  const all = await loadBuildings();
  return all.filter((b) => matches(b, q)).slice(0, 6).map((b) => {
    const r: any = b.latest || {};
    return {
      key: 'chi-' + b.id, source: 'Chicago city data', label: b.name || b.address, sub: `${b.address} · ${Math.round(b.sqft).toLocaleString()} sq ft · ${b.type}`, year: String(r.data_year || b.latestYear || ''),
      fill: { name: b.name || b.address, address: b.address, city: 'chicago' as CityId, type: chicagoType(b.type), sqft: Math.round(b.sqft), kwh: Math.round(n(r.electricity_use_kbtu) / KWH), therms: Math.round(n(r.natural_gas_use_kbtu) / THERM), oilGal: 0, steamKbtu: Math.round(n(r.district_steam_use_kbtu)) },
    };
  });
}

const NYC_API = 'https://data.cityofnewyork.us/resource/5zyy-y8am.json';
export async function searchNyc(q: string): Promise<Hit[]> {
  const s = q.toUpperCase().replace(/'/g, "''");
  const where = `upper(property_name) like '%${s}%' OR upper(address_1) like '%${s}%'`;
  const url = `${NYC_API}?$select=property_id,report_year,property_name,address_1,city,postal_code,primary_property_type,property_gfa_self_reported,electricity_use_grid_purchase,natural_gas_use_kbtu,fuel_oil_2_use_kbtu,fuel_oil_4_use_kbtu,district_steam_use_kbtu&$where=${encodeURIComponent(where)}&$order=report_year DESC&$limit=12`;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 6000);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error('nyc ' + res.status);
    const rows: any[] = await res.json();
    const seen = new Set<string>();
    return rows.filter((r) => { const k = r.property_id || r.address_1; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 6).map((r) => ({
      key: 'nyc-' + (r.property_id || r.address_1), source: 'New York public data' as HitSource, label: r.property_name || r.address_1,
      sub: `${r.address_1}, ${r.city || 'New York'} · ${Math.round(n(r.property_gfa_self_reported)).toLocaleString()} sq ft · ${r.primary_property_type || ''}`, year: r.report_year,
      fill: { name: r.property_name || r.address_1, address: `${r.address_1}, ${r.city || ''}`.replace(/, $/, ''), city: 'nyc' as CityId, type: nycType(r.primary_property_type || ''), sqft: Math.round(n(r.property_gfa_self_reported)), kwh: Math.round(n(r.electricity_use_grid_purchase) / KWH), therms: Math.round(n(r.natural_gas_use_kbtu) / THERM), oilGal: Math.round((n(r.fuel_oil_2_use_kbtu) + n(r.fuel_oil_4_use_kbtu)) / OIL), steamKbtu: Math.round(n(r.district_steam_use_kbtu)) },
    }));
  } finally { clearTimeout(t); }
}

/* Cities whose public building data Civic reads today, and those it cannot yet. */
export const SEARCHABLE: CityId[] = ['chicago', 'nyc'];
