import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandPage, PageHero, Section, Btn, INK } from './brand';

/* Open data API: static JSON built from the City's benchmarking data on every deploy. */
const FIELDS: [string, string][] = [
  ['id, civicId', 'City benchmarking ID, and the Civic ID (CIV-CHI-<id>)'],
  ['name, address, zip, communityArea', 'As filed with the City'],
  ['type, sqft, yearBuilt', 'Primary property type, gross floor area, year built'],
  ['dataYear, reportingStatus', 'The latest year the building reported, and its status'],
  ['siteEui, sourceEui, weatherNormalizedSiteEui', 'Energy use intensity, kBtu per sq ft'],
  ['energyStarScore, chicagoEnergyRating', 'ENERGY STAR score (1 to 100) and the City star rating (0 to 4)'],
  ['electricityKbtu, naturalGasKbtu, districtSteamKbtu', 'Reported energy use by fuel'],
  ['ghgTons, ghgIntensityKgPerSqft', 'Reported emissions'],
  ['latitude, longitude', 'As published by the City'],
  ['history[]', 'Every reported year: siteEui, energyStarScore, ghgTons'],
];

export function DevelopersPage() {
  const base = `${location.origin}${location.pathname.replace(/[^/]*$/, '')}`;
  const [meta, setMeta] = useState<any>(null);
  useEffect(() => { fetch('./api/v1/meta.json').then((r) => r.json()).then(setMeta).catch(() => setMeta(false)); }, []);
  const js = `const res = await fetch("${base}api/v1/buildings.json");
const { meta, buildings } = await res.json();
const loop = buildings.filter(b => b.type === "Office" && b.energyStarScore !== null && b.energyStarScore < 50);
console.log(meta.count, loop.length);`;
  const curl = `curl -s ${base}api/v1/meta.json
curl -s ${base}api/v1/buildings.json -o buildings.json`;
  const code = 'block whitespace-pre overflow-x-auto rounded-xl p-4 text-[12.5px] leading-relaxed font-geist-mono text-white';
  return (
    <BrandPage>
      <PageHero art="data" eyebrow="Developers · Open data API" title={<>Chicago building energy data, as JSON.</>} lead="Every benchmarked Chicago building, its latest City record and its full reporting history, in one file. Free to use, no key needed. Rebuilt from the City's data on every release.">
        <Btn href="./api/v1/buildings.json">Open buildings.json</Btn>
        <Btn variant="ghost" href="./api/v1/meta.json">meta.json</Btn>
      </PageHero>

      <Section eyebrow="Status" title={meta ? `${meta.count.toLocaleString()} buildings, live` : meta === false ? 'Could not reach the API from this page' : 'Checking the API…'} lead={meta ? `Generated ${new Date(meta.generatedAt).toLocaleString()}. Source: ${meta.source.publisher}, ${meta.source.dataset}.` : undefined}>
        <div className="grid md:grid-cols-2 gap-4">
          <div><p className="font-geist-mono text-[11px] uppercase tracking-[0.16em] text-primary/50 mb-2">JavaScript</p><code className={code} style={{ background: INK }}>{js}</code></div>
          <div><p className="font-geist-mono text-[11px] uppercase tracking-[0.16em] text-primary/50 mb-2">Command line</p><code className={code} style={{ background: INK }}>{curl}</code></div>
        </div>
      </Section>

      <Section eyebrow="Endpoints" title="Two files, read only">
        <div className="rounded-2xl border border-primary/10 bg-white/70 divide-y divide-primary/10 text-sm">
          {[['GET', '/api/v1/buildings.json', '{ meta, buildings[] }: every building, latest record plus history (about 4 MB)'], ['GET', '/api/v1/meta.json', 'Count, generation time, source and license']].map(([m, p, d]) => (
            <div key={p} className="p-4 flex flex-wrap gap-3 items-baseline"><span className="font-geist-mono text-xs px-2 py-0.5 rounded" style={{ background: '#E8EEDF' }}>{m}</span><code className="font-geist-mono">{p}</code><span className="text-primary/60">{d}</span></div>
          ))}
        </div>
      </Section>

      <Section eyebrow="Fields" title="What each building carries">
        <div className="rounded-2xl border border-primary/10 bg-white/70 divide-y divide-primary/10 text-sm">
          {FIELDS.map(([f, d]) => <div key={f} className="p-4 grid md:grid-cols-[1fr_1.4fr] gap-2"><code className="font-geist-mono text-[13px]">{f}</code><span className="text-primary/65">{d}</span></div>)}
        </div>
        <p className="text-xs text-primary/50 mt-4">Values are as reported to the City and are null where a building did not report them. Civic's modeled spend and opportunity scores are not in the open API.</p>
      </Section>

      <Section eyebrow="Enterprise" title="Scores, private data and higher limits" lead="Enterprise customers get Civic's opportunity scores and modeled spend, their own bills and interval data joined to each building, and a keyed API sized to their use.">
        <div className="flex flex-wrap gap-3"><Btn to="/contact">Talk to us</Btn><Btn variant="ghost" to="/pricing">See plans</Btn></div>
        <p className="text-xs text-primary/50 mt-4">Use of the City's data follows the <a className="underline" href="https://data.cityofchicago.org/Environment-Sustainable-Development/Chicago-Energy-Benchmarking/xq83-jr8c" target="_blank" rel="noopener noreferrer">City of Chicago Data Portal</a> terms. <Link to="/data-sources" className="underline">All data sources</Link>.</p>
      </Section>
    </BrandPage>
  );
}

export default DevelopersPage;
