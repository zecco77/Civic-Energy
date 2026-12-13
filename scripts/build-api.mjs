// Builds the open data API: static JSON files served with the site under /api/v1/.
// Source: public/data/benchmarking.json (City of Chicago Energy Benchmarking, all years).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const rows = JSON.parse(readFileSync('public/data/benchmarking.json', 'utf8'));
const head = rows[0];
const idx = Object.fromEntries(head.map((h, i) => [h, i]));
const num = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v));
const str = (v) => (v === null || v === undefined || v === '' ? null : String(v));

const latest = new Map();
const history = new Map();
for (const r of rows.slice(1)) {
  const id = str(r[idx.id]); const y = num(r[idx.data_year]);
  if (!id || !y) continue;
  if (!latest.has(id) || y > num(latest.get(id)[idx.data_year])) latest.set(id, r);
  const h = history.get(id) || [];
  h.push({ year: y, siteEui: num(r[idx.site_eui_kbtu_sq_ft]), energyStarScore: num(r[idx.energy_star_score]), ghgTons: num(r[idx.total_ghg_emissions_metric_tons_co2e]) });
  history.set(id, h);
}

const buildings = [...latest.values()].map((r) => {
  const id = str(r[idx.id]);
  return {
    id, civicId: `CIV-CHI-${id}`,
    name: str(r[idx.property_name]), address: str(r[idx.address]), zip: str(r[idx.zip_code]), communityArea: str(r[idx.community_area]),
    type: str(r[idx.primary_property_type]), sqft: num(r[idx.gross_floor_area_buildings_sq_ft]), yearBuilt: num(r[idx.year_built]),
    dataYear: num(r[idx.data_year]), reportingStatus: str(r[idx.reporting_status]),
    siteEui: num(r[idx.site_eui_kbtu_sq_ft]), sourceEui: num(r[idx.source_eui_kbtu_sq_ft]), weatherNormalizedSiteEui: num(r[idx.weather_normalized_site_eui_kbtu_sq_ft]),
    energyStarScore: num(r[idx.energy_star_score]), chicagoEnergyRating: num(r[idx.chicago_energy_rating]),
    electricityKbtu: num(r[idx.electricity_use_kbtu]), naturalGasKbtu: num(r[idx.natural_gas_use_kbtu]), districtSteamKbtu: num(r[idx.district_steam_use_kbtu]),
    ghgTons: num(r[idx.total_ghg_emissions_metric_tons_co2e]), ghgIntensityKgPerSqft: num(r[idx.ghg_intensity_kg_co2e_sq_ft]),
    latitude: num(r[idx.latitude]), longitude: num(r[idx.longitude]),
    history: (history.get(id) || []).sort((a, b) => a.year - b.year),
  };
}).sort((a, b) => (a.name || '').localeCompare(b.name || ''));

const meta = {
  version: 'v1', generatedAt: new Date().toISOString(), count: buildings.length,
  source: { publisher: 'City of Chicago', dataset: 'Chicago Energy Benchmarking', url: 'https://data.cityofchicago.org/Environment-Sustainable-Development/Chicago-Energy-Benchmarking/xq83-jr8c', license: 'City of Chicago Data Portal terms of use' },
  endpoints: { buildings: '/api/v1/buildings.json', meta: '/api/v1/meta.json' },
  note: 'Reported values as filed with the City. Fields are null where a building did not report them.',
};

mkdirSync('public/api/v1', { recursive: true });
writeFileSync('public/api/v1/buildings.json', JSON.stringify({ meta, buildings }));
writeFileSync('public/api/v1/meta.json', JSON.stringify(meta, null, 2));
console.log(`api: ${buildings.length} buildings`);
