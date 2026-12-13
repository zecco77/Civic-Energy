import { useEffect, useMemo, useRef, useState, ReactNode } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { X, ArrowRight } from '../icons';
import { BenchmarkingData } from '../services/chicagoData';
import { loadBenchmarking, latestPerBuilding } from '../services/localBenchmarking';
import { calculateFinancials, formatCurrency } from '../services/financials';

/*
  An ink-drawn, living miniature of the Chicago Loop for the Civic hero.
  The street grid is stylised. Every building with data is paired with a real
  record from the City of Chicago Energy Benchmarking dataset (Loop ZIP codes);
  bigger real buildings go to taller towers. Positions are not exact.
*/

const PAPER = new THREE.Color('#F4F0E8'), NAVY = new THREE.Color('#172036');
const LINE_DAY = new THREE.Color('#292929'), LINE_NIGHT = new THREE.Color('#A9BEE6');
const TINT_NIGHT = new THREE.Color('#6A759E');
const LOOP_ZIPS = new Set(['60601', '60602', '60603', '60604', '60605', '60606', '60607', '60610', '60611', '60654', '60661']);
const ENERGY = ['#8EAD83', '#B9C27A', '#E7C96D', '#E0A877', '#D98B70', '#C9584A'];
const STYLE_COL: Record<string, string> = { glass: '#A9C8DA', glassD: '#7E9DB3', dark: '#4A4A50', stone: '#E3D7C3', lime: '#EADFC8', cream: '#F6EBD2', brick: '#D98B70', brickD: '#BE765E', none: '#ECE6DA' };

type Lot = { x0: number; x1: number; z0: number; z1: number; score: number; willis?: boolean };
type Bldg = { lot: Lot; h: number; style: string; rec: BenchmarkingData | null; masses: number[]; pct: number | null; top: THREE.Vector3 };

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Stylised Loop plan (x east, z south). Streets are centre lines.
const V = [{ n: 'Clinton St', x: -96 }, { n: 'Canal St', x: -82 }, { n: 'Wacker Dr', x: -60 }, { n: 'Wells St', x: -48 }, { n: 'LaSalle St', x: -36 }, { n: 'Dearborn St', x: -24 }, { n: 'State St', x: -12 }, { n: 'Wabash Ave', x: 0 }, { n: 'Michigan Ave', x: 12 }];
const H = [{ n: 'Hubbard St', z: -76 }, { n: 'Kinzie St', z: -62 }, { n: 'Lake St', z: -40 }, { n: 'Randolph St', z: -28 }, { n: 'Madison St', z: -16 }, { n: 'Adams St', z: -4 }, { n: 'Jackson Blvd', z: 8 }, { n: 'Van Buren St', z: 20 }, { n: 'Congress Pkwy', z: 32 }, { n: 'Roosevelt Rd', z: 46 }];
const EXT = { x0: -104, x1: 80, z0: -86, z1: 54 };
const HW = 1.7;
const RIVER_N = { x0: -76, x1: 60, z0: -54, z1: -47 };
const RIVER_S = { x0: -76, x1: -69, z0: -54, z1: 54 };
const LAKE = { x0: 60, x1: 80, z0: -86, z1: 54 };
const PARK = { x0: 14, x1: 60, z0: -46, z1: 54 };
const inR = (x: number, z: number, r: { x0: number; x1: number; z0: number; z1: number }, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
const isWater = (x: number, z: number) => inR(x, z, RIVER_N) || inR(x, z, RIVER_S) || inR(x, z, LAKE);

function buildLots(r: () => number): Lot[] {
  const xs = [EXT.x0 + 2, ...V.map((v) => v.x), PARK.x0].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);
  const zs = [EXT.z0 + 2, ...H.map((h) => h.z), EXT.z1 - 2].sort((a, b) => a - b);
  const lots: Lot[] = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    let x0 = xs[i] + HW + 0.8, x1 = xs[i + 1] - HW - 0.8, z0 = zs[j] + HW + 0.8, z1 = zs[j + 1] - HW - 0.8;
    if (x0 >= PARK.x0 - 1) continue;
    // trim blocks against the river
    for (const w of [RIVER_N, RIVER_S]) {
      if (x1 > w.x0 && x0 < w.x1 && z1 > w.z0 && z0 < w.z1) {
        if (w === RIVER_N) { if ((z0 + z1) / 2 < (w.z0 + w.z1) / 2) z1 = Math.min(z1, w.z0 - 1); else z0 = Math.max(z0, w.z1 + 1); }
        else { if ((x0 + x1) / 2 < (w.x0 + w.x1) / 2) x1 = Math.min(x1, w.x0 - 1); else x0 = Math.max(x0, w.x1 + 1); }
      }
    }
    if (x1 - x0 < 3 || z1 - z0 < 3 || isWater((x0 + x1) / 2, (z0 + z1) / 2)) continue;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (cx > -60 && cx < -48 && cz > -4 && cz < 8) { lots.push({ x0, x1, z0, z1, score: 1e9, willis: true }); continue; }
    const central = Math.max(0.25, 1.3 - Math.hypot(cx + 24, cz + 8) / 90);
    const alongX = x1 - x0 >= z1 - z0, L = alongX ? x1 - x0 : z1 - z0, D = alongX ? z1 - z0 : x1 - x0;
    const k = Math.max(1, Math.round(L / 6.2)), rows = D > 9 ? 2 : 1;
    for (let a = 0; a < k; a++) for (let b = 0; b < rows; b++) {
      const a0 = (alongX ? x0 : z0) + (L * a) / k + 0.15, a1 = (alongX ? x0 : z0) + (L * (a + 1)) / k - 0.15;
      const b0 = (alongX ? z0 : x0) + (D * b) / rows + 0.15, b1 = (alongX ? z0 : x0) + (D * (b + 1)) / rows - 0.15;
      const lot = alongX ? { x0: a0, x1: a1, z0: b0, z1: b1 } : { x0: b0, x1: b1, z0: a0, z1: a1 };
      lots.push({ ...lot, score: central * (0.35 + r()) * Math.sqrt((lot.x1 - lot.x0) * (lot.z1 - lot.z0)) });
    }
  }
  return lots;
}

function pctColor(p: number | null) { if (p == null) return STYLE_COL.none; return ENERGY[Math.min(ENERGY.length - 1, Math.floor(p * ENERGY.length))]; }

type Showcase = { bi: number; b: Bldg };
const MONO_LO = new THREE.Color('#F4F1E8'), MONO_HI = new THREE.Color('#CBD5C0');

const CHATS = [
  (t: string) => [`Why is our ${/school/i.test(t) ? 'school\'s' : 'building\'s'} gas bill so high?`, 'Heating runs above similar buildings. Here is a plan ranked by payback.', 'HVAC contractor matched, license checked'],
  () => ['Can we cut costs without a big project?', 'Start with LED and controls, with ComEd incentives stacked.', 'Lighting contractor booked for Tuesday'],
  () => ['What would a full retrofit pay back?', 'Envelope and boiler upgrades, financed through C-PACE.', 'Two quotes requested from licensed installers'],
];

export function CityHero({ children, onSelect }: { children?: ReactNode; onSelect?: (b: BenchmarkingData) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pinsRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const api = useRef<{ setEnergy: (e: boolean) => void; focus: (i: number) => void; reset: () => void; clear: () => void } | null>(null);
  const [rows, setRows] = useState<BenchmarkingData[] | null>(null);
  const [energy, setEnergy] = useState(false);
  const [sel, setSel] = useState<Bldg | null>(null);
  const [show, setShow] = useState<Showcase[]>([]);
  const [active, setActive] = useState(0);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => { loadBenchmarking().then((r) => setRows(latestPerBuilding(r))).catch(() => setRows([])); }, []);

  // Pair lots with real records.
  const plan = useMemo(() => {
    if (!rows) return null;
    const r = rng(1873);
    const lots = buildLots(r).sort((a, b) => b.score - a.score);
    const willisRec = rows.find((b) => /willis tower/i.test(b.property_name || '')) || null;
    const pool = rows.filter((b) => LOOP_ZIPS.has(String(b.zip_code || '').slice(0, 5)) && Number(b.gross_floor_area_buildings_sq_ft) > 0 && Number(b.site_eui_kbtu_sq_ft) > 0 && b !== willisRec)
      .sort((a, b) => Number(b.gross_floor_area_buildings_sq_ft) - Number(a.gross_floor_area_buildings_sq_ft));
    // percentile of site EUI within each property type
    const byType: Record<string, number[]> = {};
    for (const b of rows) { const t = b.primary_property_type || 'Other', e = Number(b.site_eui_kbtu_sq_ft); if (e > 0) (byType[t] ||= []).push(e); }
    for (const t in byType) byType[t].sort((a, b) => a - b);
    const pct = (b: BenchmarkingData) => { const arr = byType[b.primary_property_type || 'Other']; const e = Number(b.site_eui_kbtu_sq_ft); if (!arr || !(e > 0)) return null; let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < e) lo = m + 1; else hi = m; } return lo / arr.length; };
    const gMax = Math.log(Number(pool[0]?.gross_floor_area_buildings_sq_ft) || 1e6), gMin = Math.log(20000);
    let k = 0;
    return lots.map((lot): Bldg => {
      if (lot.willis) return { lot, h: 64, style: 'dark', rec: willisRec, masses: [], pct: willisRec ? pct(willisRec) : null, top: new THREE.Vector3() };
      const rec = k < pool.length && r() < 0.86 ? pool[k++] : null;
      const g = rec ? Math.log(Math.max(20000, Number(rec.gross_floor_area_buildings_sq_ft))) : gMin + r() * 0.8;
      const t = Math.max(0, Math.min(1, (g - gMin) / (gMax - gMin)));
      const h = 2.2 + 38 * Math.pow(t, 1.5) + r() * 2;
      const type = rec?.primary_property_type || '';
      const style = h > 26 ? (r() < 0.6 ? (r() < 0.5 ? 'glass' : 'glassD') : r() < 0.5 ? 'dark' : 'lime') : /school|multifamily|residential/i.test(type) ? (r() < 0.6 ? 'brick' : 'brickD') : ['stone', 'cream', 'lime', 'glass', 'brick'][Math.floor(r() * 5)];
      return { lot, h, style, rec, masses: [], pct: rec ? pct(rec) : null, top: new THREE.Vector3() };
    });
  }, [rows]);


  useEffect(() => {
    if (!plan || !canvasRef.current || !wrap.current) return;
    const canvas = canvasRef.current, host = wrap.current;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mobile = matchMedia('(max-width: 900px)').matches;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    // fixed isometric camera, like an architect's axonometric drawing
    const camera = new THREE.OrthographicCamera(-100, 100, 100, -100, 1, 2000);
    const DIR = new THREE.Vector3(1, 1.08, 1.18).normalize();
    const HOME_T = new THREE.Vector3(-16, 0, -14);
    const target = HOME_T.clone();
    const hemi = new THREE.HemisphereLight(0xffffff, 0xE6D9C4, 2.0); scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xFFF6E8, 2.2); sun.position.set(-90, 200, 60); sun.castShadow = true;
    sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 10, far: 600 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
    scene.add(sun);
    const ramp = new THREE.DataTexture(new Uint8Array([170, 215, 245, 255]), 4, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
    const toon = (o: THREE.MeshToonMaterialParameters = {}) => new THREE.MeshToonMaterial({ gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...o });
    const tinted: THREE.MeshToonMaterial[] = [];
    const lineMat = new THREE.LineBasicMaterial({ color: '#4A5A48', transparent: true, opacity: 0.45 });
    const lineSoft = new THREE.LineBasicMaterial({ color: '#4A5A48', transparent: true, opacity: 0.22 });
    const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const unitEdges = new THREE.EdgesGeometry(unitBox);
    const disposables: { dispose: () => void }[] = [unitBox, unitEdges, lineMat, lineSoft, ramp];

    // static scene: merged colored boxes plus merged ink edges
    const staticGeos: THREE.BufferGeometry[] = [], staticEdges: THREE.BufferGeometry[] = [], softEdges: THREE.BufferGeometry[] = [];
    const sbox = (x: number, y: number, z: number, w: number, h: number, d: number, col: string, edge: 'ink' | 'soft' | 'none' = 'soft') => {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d));
      const g = unitBox.clone().applyMatrix4(m).toNonIndexed(); g.deleteAttribute('uv');
      const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); staticGeos.push(g);
      if (edge !== 'none') (edge === 'ink' ? staticEdges : softEdges).push(unitEdges.clone().applyMatrix4(m));
    };
    // base slab
    sbox((EXT.x0 + EXT.x1) / 2, -4, (EXT.z0 + EXT.z1) / 2, EXT.x1 - EXT.x0, 3, EXT.z1 - EXT.z0, '#CDBA9C', 'ink');
    sbox((EXT.x0 + EXT.x1) / 2, -9, (EXT.z0 + EXT.z1) / 2, EXT.x1 - EXT.x0 - 2, 5, EXT.z1 - EXT.z0 - 2, '#B8A88F', 'ink');
    sbox((EXT.x0 + EXT.x1) / 2, -1, (EXT.z0 + EXT.z1) / 2, EXT.x1 - EXT.x0, 1, EXT.z1 - EXT.z0, '#D9D5CE', 'none');
    // park and beach plates
    sbox((PARK.x0 + PARK.x1) / 2, 0, (PARK.z0 + PARK.z1) / 2, PARK.x1 - PARK.x0 - 1, 0.2, PARK.z1 - PARK.z0 - 1, '#C6D9AE');
    sbox(PARK.x0 + (PARK.x1 - PARK.x0) * 0.5, 0.02, -10, 20, 0.22, 14, '#E9E0CC', 'soft');
    // block plates
    const xs = [EXT.x0 + 2, ...V.map((v) => v.x), PARK.x0].sort((a, b) => a - b);
    const zs = [EXT.z0 + 2, ...H.map((h) => h.z), EXT.z1 - 2].sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
      const x0 = xs[i] + HW, x1 = xs[i + 1] - HW, z0 = zs[j] + HW, z1 = zs[j + 1] - HW;
      if (x0 >= PARK.x0 - 1) continue;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (isWater(cx, cz)) continue;
      let ax0 = x0, ax1 = x1, az0 = z0, az1 = z1;
      if (az1 > RIVER_N.z0 && az0 < RIVER_N.z1) { if (cz < RIVER_N.z0) az1 = RIVER_N.z0 - 0.5; else az0 = RIVER_N.z1 + 0.5; }
      if (ax1 > RIVER_S.x0 && ax0 < RIVER_S.x1) { if (cx < RIVER_S.x0) ax1 = RIVER_S.x0 - 0.5; else ax0 = RIVER_S.x1 + 0.5; }
      if (ax1 - ax0 > 1 && az1 - az0 > 1) sbox((ax0 + ax1) / 2, 0, (az0 + az1) / 2, ax1 - ax0, 0.2, az1 - az0, '#ECE6DA');
    }
    // lane marks
    for (const v of V) for (let z = EXT.z0 + 4; z < EXT.z1 - 3; z += 2.6) if (!isWater(v.x, z) && !H.some((h) => Math.abs(h.z - z) < 2.6)) sbox(v.x, 0.01, z, 0.12, 0.01, 1.1, '#FFFDF7', 'none');
    for (const h of H) for (let x = EXT.x0 + 4; x < PARK.x0 - 2; x += 2.6) if (!isWater(x, h.z) && !V.some((v) => Math.abs(v.x - x) < 2.6)) sbox(x, 0.01, h.z, 1.1, 0.01, 0.12, '#FFFDF7', 'none');
    // bridges
    for (const v of V) if (v.x > RIVER_N.x0 && v.x < RIVER_N.x1) { sbox(v.x, -0.35, (RIVER_N.z0 + RIVER_N.z1) / 2, HW * 2 + 0.6, 0.35, RIVER_N.z1 - RIVER_N.z0 + 1.6, '#6E6E6E', 'ink'); for (const s of [-1, 1]) sbox(v.x + s * (HW + 0.2), 0, (RIVER_N.z0 + RIVER_N.z1) / 2, 0.12, 0.5, RIVER_N.z1 - RIVER_N.z0 + 1.6, '#A2A2A2', 'ink'); }
    for (const h of H) if (h.z > RIVER_S.z0 && h.z < RIVER_S.z1) { sbox((RIVER_S.x0 + RIVER_S.x1) / 2, -0.35, h.z, RIVER_S.x1 - RIVER_S.x0 + 1.6, 0.35, HW * 2 + 0.6, '#6E6E6E', 'ink'); for (const s of [-1, 1]) sbox((RIVER_S.x0 + RIVER_S.x1) / 2, 0, h.z + s * (HW + 0.2), RIVER_S.x1 - RIVER_S.x0 + 1.6, 0.5, 0.12, '#A2A2A2', 'ink'); }
    // Buckingham Fountain
    const fx = 40, fz = 26;
    for (const [r, y, hh, c] of [[5, 0.2, 0.5, '#E8C4B0'], [3, 0.7, 0.6, '#E8C4B0'], [1.6, 1.3, 0.8, '#E8C4B0']] as [number, number, number, string][]) {
      const g = new THREE.CylinderGeometry(r, r, hh, 20).translate(fx, y + hh / 2, fz).toNonIndexed(); g.deleteAttribute('uv');
      const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); staticGeos.push(g); staticEdges.push(new THREE.EdgesGeometry(new THREE.CylinderGeometry(r, r, hh, 20).translate(fx, y + hh / 2, fz), 40));
    }
    // 'L' structure: elevated track around the Loop (Lake, Wells, Van Buren, Wabash)
    const LOOP_PATH: [number, number][] = [[-48, -40], [0, -40], [0, 20], [-48, 20]];
    const TRACK_Y = 3.4;
    for (let i = 0; i < 4; i++) {
      const [ax, az] = LOOP_PATH[i], [bx, bz] = LOOP_PATH[(i + 1) % 4];
      const len = Math.hypot(bx - ax, bz - az), horiz = az === bz;
      sbox((ax + bx) / 2, TRACK_Y, (az + bz) / 2, horiz ? len + 1.6 : 1.6, 0.35, horiz ? 1.6 : len + 1.6, '#5A524A', 'ink');
      for (let s = 0; s <= len; s += 4) { const t = s / len; sbox(ax + (bx - ax) * t, 0, az + (bz - az) * t, 0.3, TRACK_Y, 0.3, '#6E6E6E', 'none'); }
    }
    const staticMat = toon({ vertexColors: true }); tinted.push(staticMat);
    const staticMesh = new THREE.Mesh(mergeGeometries(staticGeos), staticMat); staticMesh.receiveShadow = true; staticMesh.castShadow = true; scene.add(staticMesh);
    const inkLines = new THREE.LineSegments(mergeGeometries(staticEdges), lineMat); scene.add(inkLines);
    const softLines = new THREE.LineSegments(mergeGeometries(softEdges), lineSoft); scene.add(softLines);
    staticGeos.forEach((g) => g.dispose()); staticEdges.forEach((g) => g.dispose()); softEdges.forEach((g) => g.dispose());
    disposables.push(staticMesh.geometry, inkLines.geometry, softLines.geometry, staticMat);

    // water
    const waterMat = new THREE.MeshToonMaterial({ color: '#A9C8DA', gradientMap: ramp, transparent: true, opacity: 0.94 }); disposables.push(waterMat);
    for (const w of [RIVER_N, RIVER_S, LAKE]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w.x1 - w.x0, w.z1 - w.z0).rotateX(-Math.PI / 2), waterMat); m.position.set((w.x0 + w.x1) / 2, -0.9, (w.z0 + w.z1) / 2); m.receiveShadow = true; scene.add(m); disposables.push(m.geometry); }

    // trees in the park
    const r = rng(42);
    const treeGeo = new THREE.IcosahedronGeometry(1, 0); const treeMat = toon({ color: '#8EAD83' }); tinted.push(treeMat); disposables.push(treeGeo, treeMat);
    const trees: THREE.Matrix4[] = [];
    for (let i = 0; i < 160; i++) { const x = PARK.x0 + 2 + r() * (PARK.x1 - PARK.x0 - 4), z = PARK.z0 + 2 + r() * (PARK.z1 - PARK.z0 - 4); if (Math.abs(x - fx) < 7 && Math.abs(z - fz) < 7) continue; if (Math.abs(x - 37) < 11 && Math.abs(z + 10) < 8) continue; if (Math.abs(x - 36) < HW + 1) continue; const s = 0.9 + r() * 0.9; trees.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.8 + s, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r(), r(), r())), new THREE.Vector3(s, s * 1.1, s))); }
    const treeMesh = new THREE.InstancedMesh(treeGeo, treeMat, trees.length); trees.forEach((m, i) => treeMesh.setMatrixAt(i, m)); treeMesh.castShadow = true; scene.add(treeMesh);

    // buildings: one instanced box per mass
    const masses: { m: THREE.Matrix4; b: number }[] = [];
    const edgeGeos: THREE.BufferGeometry[] = [];
    const addMass = (bi: number, x: number, y: number, z: number, w: number, h: number, d: number) => {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d));
      plan[bi].masses.push(masses.length); masses.push({ m, b: bi }); edgeGeos.push(unitEdges.clone().applyMatrix4(m));
    };
    plan.forEach((b, bi) => {
      const { x0, x1, z0, z1 } = b.lot, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = 0.2;
      if (b.lot.willis) {
        // nine bundled tubes stepping back, like the real tower
        const s = Math.min(w, d) * 0.62, c = s / 3, hs = [[44, 44, 44], [56, 64, 56], [44, 56, 44]];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const hh = (i === 1 || j === 1) ? (i === 1 && j === 1 ? 64 : hs[i][j]) : (i + j) % 4 === 0 ? 36 : 50; addMass(bi, cx - s / 2 + c * (i + 0.5), y0, cz - s / 2 + c * (j + 0.5), c, hh, c); }
        b.top.set(cx, y0 + 64 + 12, cz);
        return;
      }
      if (b.h > 22 && (b.style === 'lime' || b.style === 'stone')) {
        addMass(bi, cx, y0, cz, w, b.h * 0.6, d); addMass(bi, cx, y0 + b.h * 0.6, cz, w * 0.76, b.h * 0.25, d * 0.76); addMass(bi, cx, y0 + b.h * 0.85, cz, w * 0.5, b.h * 0.15, d * 0.5);
      } else {
        addMass(bi, cx, y0, cz, w, b.h, d);
        if (b.h > 10) addMass(bi, cx + (r() - 0.5) * w * 0.3, y0 + b.h, cz + (r() - 0.5) * d * 0.3, Math.min(2.4, w * 0.4), 0.8, Math.min(2, d * 0.4));
      }
      b.top.set(cx, y0 + b.h + 1, cz);
    });
    const bMat = toon({ color: '#ffffff' }); tinted.push(bMat); disposables.push(bMat);
    const bMesh = new THREE.InstancedMesh(unitBox, bMat, masses.length); bMesh.castShadow = true; bMesh.receiveShadow = true;
    masses.forEach((ms, i) => bMesh.setMatrixAt(i, ms.m));
    scene.add(bMesh);
    const bLines = new THREE.LineSegments(mergeGeometries(edgeGeos), lineMat); scene.add(bLines); edgeGeos.forEach((g) => g.dispose()); disposables.push(bLines.geometry);
    // Willis antennas
    const willis = plan.find((b) => b.lot.willis);
    if (willis) {
      const { x0, x1, z0, z1 } = willis.lot, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (const dx of [-1.2, 1.2]) { const g = new THREE.CylinderGeometry(0.18, 0.18, 12, 6).translate(cx + dx, 0.2 + 64 + 6, cz); const m = new THREE.Mesh(g, bMat); scene.add(m); const l = new THREE.LineSegments(new THREE.EdgesGeometry(g, 40), lineMat); scene.add(l); disposables.push(g, l.geometry); }
    }


    // moving things: cars, 'L' trains, boats
    const carGeo = new THREE.BoxGeometry(1, 0.7, 1.9).translate(0, 0.55, 0); const carMat = toon({ color: '#ffffff' }); tinted.push(carMat); disposables.push(carGeo, carMat);
    const CAR_COLS = ['#F4F1EA', '#A9C8DA', '#D98B70', '#F2C94C', '#4A4A50', '#8EAD83', '#3A6EA5'];
    type Car = { ax: 'v' | 'h'; c: number; dir: number; t: number; v: number; lo: number; hi: number };
    const cars: Car[] = [];
    const cr = rng(9);
    for (let i = 0; i < (mobile ? 40 : 70); i++) {
      if (cr() < 0.5) { const v = V[Math.floor(cr() * V.length)]; const dir = cr() < 0.5 ? 1 : -1; cars.push({ ax: 'v', c: v.x + dir * 0.8, dir, t: cr(), v: 6 + cr() * 6, lo: EXT.z0 + 4, hi: EXT.z1 - 4 }); }
      else { const h = H[Math.floor(cr() * H.length)]; const dir = cr() < 0.5 ? 1 : -1; cars.push({ ax: 'h', c: h.z - dir * 0.8, dir, t: cr(), v: 6 + cr() * 6, lo: EXT.x0 + 4, hi: PARK.x0 - 2 }); }
    }
    const carMesh = new THREE.InstancedMesh(carGeo, carMat, cars.length); carMesh.castShadow = true; scene.add(carMesh);
    cars.forEach((_, i) => carMesh.setColorAt(i, new THREE.Color(CAR_COLS[i % CAR_COLS.length])));
    const trainGeo = new THREE.BoxGeometry(1.3, 1.2, 4.2).translate(0, 0.6, 0); const trainMat = toon({ color: '#C9CCD0' }); tinted.push(trainMat); disposables.push(trainGeo, trainMat);
    const TRAINS = 3, CARS_PER = 4; const trainMesh = new THREE.InstancedMesh(trainGeo, trainMat, TRAINS * CARS_PER); trainMesh.castShadow = true; scene.add(trainMesh);
    const loopLen = 2 * (48 + 60);
    const loopAt = (s: number, out: THREE.Vector3) => { s = ((s % loopLen) + loopLen) % loopLen; const segs = [[-48, -40, 0, -40], [0, -40, 0, 20], [0, 20, -48, 20], [-48, 20, -48, -40]]; for (const [ax, az, bx, bz] of segs) { const L = Math.hypot(bx - ax, bz - az); if (s <= L) { const t = s / L; out.set(ax + (bx - ax) * t, TRACK_Y + 0.2, az + (bz - az) * t); return Math.atan2(bx - ax, bz - az); } s -= L; } return 0; };
    const boatGeo = new THREE.BoxGeometry(1.6, 0.8, 5).translate(0, 0.4, 0); const boatMat = toon({ color: '#F0E6D2' }); tinted.push(boatMat); disposables.push(boatGeo, boatMat);
    const boats = [{ t: 0.1, v: 3 }, { t: 0.55, v: -2.5 }, { t: 0.8, v: 2.2 }]; const boatMesh = new THREE.InstancedMesh(boatGeo, boatMat, boats.length); scene.add(boatMesh);
    const riverLen = (RIVER_N.x1 - RIVER_S.x0) + (RIVER_S.z1 - RIVER_N.z0);
    const riverAt = (s: number, out: THREE.Vector3) => { s = ((s % riverLen) + riverLen) % riverLen; const cz = (RIVER_N.z0 + RIVER_N.z1) / 2, cx = (RIVER_S.x0 + RIVER_S.x1) / 2; const a = RIVER_N.x1 - cx; if (s < a) { out.set(RIVER_N.x1 - s, -0.9, cz); return Math.PI / 2; } out.set(cx, -0.9, cz + (s - a)); return 0; };


    // colours: one soft tint for the city, real energy colours on the showcase buildings
    const showIdx = new Set<number>();
    const picks: Showcase[] = [];
    {
      const cand = plan.map((b, bi) => ({ b, bi })).filter(({ b }) => b.rec && (b.h > 9 || b.lot.willis) && (b.pct ?? 0) > 0.68).filter(({ b }) => { const cx = (b.lot.x0 + b.lot.x1) / 2, cz = (b.lot.z0 + b.lot.z1) / 2; return cx > -66 && cx < 8 && cz > -44 && cz < 30; });
      cand.sort((a, c) => (c.b.lot.willis ? 1 : 0) - (a.b.lot.willis ? 1 : 0) || c.b.h - a.b.h);
      for (const c of cand) { const cx = (c.b.lot.x0 + c.b.lot.x1) / 2, cz = (c.b.lot.z0 + c.b.lot.z1) / 2; if (picks.every((p) => Math.hypot((p.b.lot.x0 + p.b.lot.x1) / 2 - cx, (p.b.lot.z0 + p.b.lot.z1) / 2 - cz) > 22)) picks.push(c); if (picks.length >= 6) break; }
      picks.forEach((p) => showIdx.add(p.bi));
    }
    const dummyC = new THREE.Color();
    const vr = rng(5); const jitter = plan.map(() => vr() * 0.25);
    let hover = -1, selected = -1, energyOn = false;
    const paint = () => {
      plan.forEach((b, bi) => {
        if (energyOn || showIdx.has(bi)) dummyC.set(b.rec ? pctColor(b.pct) : '#E8E2D6');
        else dummyC.copy(MONO_LO).lerp(MONO_HI, Math.min(1, b.h / 40) * 0.8 + jitter[bi]);
        if (bi === hover || bi === selected) dummyC.offsetHSL(0, 0.05, -0.1);
        for (const mi of b.masses) bMesh.setColorAt(mi, dummyC);
      });
      if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
    };
    paint();
    const selBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), new THREE.LineBasicMaterial({ color: '#D98B70' }));
    selBox.visible = false; scene.add(selBox); disposables.push(selBox.geometry, selBox.material as THREE.Material);

    // camera state: target, zoom, parallax
    let zoom = 1, zoomGoal = 1; const tGoal = HOME_T.clone();
    const par = { x: 0, y: 0, gx: 0, gy: 0 };
    let viewW = 240, viewH = 160;
    const frame = () => {
      const w = host.clientWidth, h = host.clientHeight, aspect = w / h;
      viewW = w < 700 ? 190 : w < 1100 ? 250 : 285; viewH = viewW / aspect;
      const tb = textRef.current ? textRef.current.getBoundingClientRect().height / h : 0.5;
      const shift = viewH * (0.31 + Math.max(0, tb - 0.45) * 1.3);
      camera.left = -viewW / 2; camera.right = viewW / 2; camera.top = viewH / 2 + shift; camera.bottom = -viewH / 2 + shift;
      camera.zoom = zoom; camera.updateProjectionMatrix();
    };
    const resize = () => { renderer.setSize(host.clientWidth, host.clientHeight, false); frame(); };
    const ro = new ResizeObserver(resize); ro.observe(host); if (textRef.current) ro.observe(textRef.current); resize();

    const focus = (bi: number) => {
      const b = plan[bi]; if (!b) return;
      selected = bi; paint();
      const { x0, x1, z0, z1 } = b.lot; const hh = b.lot.willis ? 76 : b.h + (b.h > 10 ? 0.8 : 0);
      selBox.scale.set(x1 - x0 + 0.5, hh + 0.4, z1 - z0 + 0.5); selBox.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); selBox.visible = true;
      tGoal.set((x0 + x1) / 2 + (host.clientWidth >= 900 ? 18 : 0), Math.min(hh * 0.5, 22), (z0 + z1) / 2); zoomGoal = 1.9;
      setSel(b);
    };
    const clear = () => { selected = -1; selBox.visible = false; paint(); setSel(null); tGoal.copy(HOME_T); zoomGoal = 1; };
    api.current = { setEnergy: (e) => { energyOn = e; paint(); }, focus, clear, reset: clear };

    // picking and parallax
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const pickAt = (cx: number, cy: number) => {
      const rect = canvas.getBoundingClientRect(); ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, camera); const hit = ray.intersectObject(bMesh, false)[0];
      return hit && hit.instanceId != null ? masses[hit.instanceId].b : -1;
    };
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) { const bi = pickAt(e.clientX, e.clientY); if (bi >= 0) focus(bi); } down = null; };
    let lastMove = 0;
    const onMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect(); par.gx = ((e.clientX - rect.left) / rect.width - 0.5); par.gy = ((e.clientY - rect.top) / rect.height - 0.5);
      if (e.pointerType !== 'mouse') return; const now = performance.now(); if (now - lastMove < 40) return; lastMove = now;
      const bi = pickAt(e.clientX, e.clientY); const tip = tipRef.current;
      if (bi !== hover) { hover = bi; paint(); canvas.style.cursor = bi >= 0 ? 'pointer' : 'default'; }
      if (tip) { const b = bi >= 0 ? plan[bi] : null; if (b) { tip.style.transform = `translate(${e.clientX - rect.left + 14}px, ${e.clientY - rect.top - 14}px)`; tip.textContent = b.rec ? (b.rec.property_name || b.rec.address || 'Building') : 'No benchmarking record'; tip.style.opacity = '1'; } else tip.style.opacity = '0'; }
    };
    const onLeave = () => { par.gx = 0; par.gy = 0; if (tipRef.current) tipRef.current.style.opacity = '0'; if (hover !== -1) { hover = -1; paint(); } };
    canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointerup', onUp); host.addEventListener('pointermove', onMove); host.addEventListener('pointerleave', onLeave);

    // pins on showcase buildings
    const pinsEl = pinsRef.current; const pinEls: HTMLButtonElement[] = [];
    if (pinsEl) {
      pinsEl.innerHTML = '';
      picks.forEach((p, k) => {
        const el = document.createElement('button'); el.className = 'civic-pin'; el.setAttribute('aria-label', `Open ${p.b.rec?.property_name || 'building'}`);
        el.innerHTML = '<i></i><b></b>'; el.onclick = () => { activeRef.current = k; setActive(k); focus(p.bi); };
        pinsEl.appendChild(el); pinEls.push(el);
      });
    }
    setShow(picks);

    let visible = true; const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(host);
    let raf = 0, last = performance.now(), firstFrame = true;
    const v = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
    const place = (el: HTMLElement | null, p: THREE.Vector3, minY = 0) => { if (!el) return; v.copy(p).project(camera); const w = host.clientWidth, h = host.clientHeight; const y = ((1 - v.y) / 2) * h; el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${y}px)`; el.dataset.flip = y < minY ? '1' : '0'; };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!visible) return;
      const k = 1 - Math.pow(0.002, dt);
      target.lerp(tGoal, k); zoom += (zoomGoal - zoom) * k;
      if (!reduce) { par.x += (par.gx - par.x) * k * 0.6; par.y += (par.gy - par.y) * k * 0.6; }
      dir.copy(DIR).applyAxisAngle(up, par.x * 0.12); dir.y += par.y * 0.08; dir.normalize();
      camera.position.copy(target).addScaledVector(dir, 500); camera.lookAt(target); camera.zoom = zoom; camera.updateProjectionMatrix();
      const speed = reduce ? 0 : 1;
      cars.forEach((c, i) => {
        const span = c.hi - c.lo; c.t = (c.t + (dt * c.v * speed * c.dir) / span + 1) % 1; const a = c.lo + span * c.t;
        if (c.ax === 'v') { v.set(c.c, 0.2, a); q.setFromAxisAngle(up, c.dir > 0 ? 0 : Math.PI); } else { v.set(a, 0.2, c.c); q.setFromAxisAngle(up, c.dir > 0 ? Math.PI / 2 : -Math.PI / 2); }
        carMesh.setMatrixAt(i, m4.compose(v, q, one.set(1, 1, 1)));
      });
      carMesh.instanceMatrix.needsUpdate = true;
      for (let t = 0; t < TRAINS; t++) for (let j = 0; j < CARS_PER; j++) { const s = now * 0.008 * speed + (t * loopLen) / TRAINS - j * 4.6; const ang = loopAt(s, v); q.setFromAxisAngle(up, ang); trainMesh.setMatrixAt(t * CARS_PER + j, m4.compose(v, q, one.set(1, 1, 1))); }
      trainMesh.instanceMatrix.needsUpdate = true;
      boats.forEach((b, i) => { b.t += dt * b.v * speed; const ang = riverAt(b.t, v); q.setFromAxisAngle(up, ang + (b.v < 0 ? Math.PI : 0)); boatMesh.setMatrixAt(i, m4.compose(v, q, one.set(1, 1, 1))); });
      boatMesh.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
      pinEls.forEach((el, i) => { place(el, picks[i].b.top); el.classList.toggle('on', i === activeRef.current); });
      const ai = activeRef.current % Math.max(1, picks.length);
      const textBottom = (textRef.current?.getBoundingClientRect().height || host.clientHeight * 0.5) + 16;
      if (picks[ai]) place(cardRef.current, picks[ai].b.top, textBottom + 140);
      const ci = (ai + 3) % Math.max(1, picks.length);
      if (picks[ci]) place(chatRef.current, picks[ci].b.top, textBottom + 100);
      if (firstFrame) { firstFrame = false; setReady(true); }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointerup', onUp); host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerleave', onLeave);
      [bMesh, carMesh, trainMesh, boatMesh, treeMesh].forEach((m) => m.dispose());
      disposables.forEach((d) => d.dispose()); renderer.dispose(); api.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);

  useEffect(() => { api.current?.setEnergy(energy); }, [energy]);

  // the data card hops between pins; the chat plays Diagnose, Plan, Fix, Verify
  useEffect(() => {
    if (!show.length || sel) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    let s = 0;
    const id = setInterval(() => {
      s = (s + 1) % 6; setStep(s);
      if (s === 0) { activeRef.current = (activeRef.current + 1) % show.length; setActive(activeRef.current); }
    }, 1100);
    return () => clearInterval(id);
  }, [show, sel]);

  const cur = show[active % Math.max(1, show.length)];
  const curF = useMemo(() => (cur?.b.rec ? calculateFinancials(cur.b.rec) : null), [cur]);
  const chatB = show[(active + 3) % Math.max(1, show.length)];
  const chat = CHATS[active % CHATS.length](chatB?.b.rec?.primary_property_type || '');
  const f = useMemo(() => (sel?.rec ? calculateFinancials(sel.rec) : null), [sel]);

  if (failed) return <div className="relative h-full">{children}</div>;

  return (
    <div ref={wrap} className="relative w-full h-full overflow-hidden text-[#292929]" style={{ background: 'radial-gradient(120% 70% at 50% 0%, #F6F3EA 35%, #E6EBDD 70%, #D9E1CE 100%)' }}>
      <style>{`
        .civic-pin{position:absolute;left:0;top:0;width:0;height:0}
        .civic-pin b{position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:#8EAD83;border:3px solid #F6F3EA;box-shadow:0 2px 8px rgba(41,41,41,.3);transition:transform .3s,background .3s}
        .civic-pin i{position:absolute;left:-15px;top:-15px;width:30px;height:30px;border-radius:50%;background:rgba(142,173,131,.35);animation:civicPulse 2.4s ease-out infinite}
        .civic-pin.on b{background:#292929;transform:scale(1.25)}
        .civic-pin:hover b{transform:scale(1.35)}
        @keyframes civicPulse{0%{transform:scale(.4);opacity:.9}100%{transform:scale(1.6);opacity:0}}
        @media (prefers-reduced-motion:reduce){.civic-pin i{animation:none;opacity:.4}}
      `}</style>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block outline-none" style={{ touchAction: 'pan-y' }} aria-label="Isometric miniature of the Chicago Loop. Click a building to see its real energy record." />
      <div className="absolute inset-x-0 top-0 h-[44%] pointer-events-none" style={{ background: 'linear-gradient(#F6F3EA 35%, rgba(246,243,234,0.85) 60%, transparent)' }} />
      <div ref={pinsRef} className="absolute inset-0 pointer-events-none [&>*]:pointer-events-auto" />

      {/* floating data card above the active pin */}
      <div ref={cardRef} className={`group absolute left-0 top-0 pointer-events-none transition-opacity duration-500 ${ready && cur && !sel ? 'opacity-100' : 'opacity-0'}`}>
        {cur?.b.rec && (
          <div key={active} className="absolute bottom-6 group-data-[flip=1]:bottom-auto group-data-[flip=1]:top-6 -left-[110px] w-[220px] rounded-2xl bg-[#1F2A24]/92 backdrop-blur-xl text-[#F6F3EA] p-4 shadow-[0_24px_50px_-20px_rgba(20,30,25,.7)] animate-[civic-card_.5s_ease-out_both]">
            <p className="text-[10.5px] opacity-60 truncate">{cur.b.rec.property_name || cur.b.rec.address}</p>
            <p className="font-geist text-[26px] leading-tight mt-1 tabular-nums">{curF ? formatCurrency(curF.savingsPotential) : '...'}</p>
            <p className="text-[11px] opacity-70">Estimated waste a year</p>
            {cur.b.pct != null && <p className="text-[11px] mt-2" style={{ color: cur.b.pct > 0.5 ? '#F0A489' : '#A8D49A' }}>{cur.b.pct > 0.5 ? '▲' : '▼'} Uses more energy than {Math.round(cur.b.pct * 100)}% of similar buildings</p>}
          </div>
        )}
      </div>

      {/* Diagnose, Plan, Fix, Verify as a short conversation */}
      <div ref={chatRef} className={`group absolute left-0 top-0 pointer-events-none hidden md:block transition-opacity duration-500 ${ready && chatB && !sel ? 'opacity-100' : 'opacity-0'}`}>
        <div className="absolute left-6 -top-24 group-data-[flip=1]:top-4 w-[250px] flex flex-col gap-1.5 text-[11.5px]">
          {[chat[0], chat[1], chat[2]].map((m, k) => (
            <span key={`${active}-${k}`} className={`self-start max-w-full px-3 py-1.5 rounded-2xl shadow-sm transition-all duration-500 ${step > k ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'} ${k === 0 ? 'bg-[#FFFDF7] text-[#292929] rounded-bl-md' : 'bg-[#C9D9B8] text-[#1F2A24] rounded-bl-md ml-4'}`}>{m}</span>
          ))}
          <span className={`self-start ml-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1F2A24] text-[#F6F3EA] text-[11px] transition-all duration-500 ${step > 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}><span className="w-3.5 h-3.5 rounded-full bg-[#8EAD83] grid place-items-center text-[9px]">✓</span> Savings verified on the bill</span>
        </div>
      </div>

      <div ref={tipRef} className="absolute left-0 top-0 pointer-events-none px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#1F2A24] text-[#F6F3EA] opacity-0 transition-opacity whitespace-nowrap" />
      {!ready && <div className="absolute inset-0 grid place-items-center pointer-events-none"><p className="font-geist-mono text-xs uppercase tracking-widest opacity-50 mt-40">Drawing the Loop...</p></div>}

      <div ref={textRef} className="absolute inset-x-0 top-0 pointer-events-none">{children}</div>

      {/* one quiet control, bottom left */}
      <div className="absolute left-4 md:left-8 bottom-5 flex items-center gap-3">
        <button aria-pressed={energy} onClick={() => setEnergy(!energy)} className="h-9 pl-2 pr-3.5 rounded-full bg-[#FFFDF7]/85 backdrop-blur border border-white/70 shadow text-[12.5px] font-medium flex items-center gap-2">
          <span className="flex rounded-full overflow-hidden w-8 h-2">{ENERGY.map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}</span>
          {energy ? 'Hide energy map' : 'Show energy map'}
        </button>
        <span className="hidden md:inline text-[11px] text-[#292929]/55">Click any building for its real energy record</span>
      </div>

      {/* selected building panel */}
      <aside aria-live="polite" className={`absolute z-10 right-3 left-3 bottom-3 md:left-auto md:bottom-auto md:right-8 md:top-[54%] md:-translate-y-1/2 md:w-[360px] rounded-[28px] border bg-[#FFFDF7]/88 border-white/70 backdrop-blur-2xl shadow-2xl p-6 transition-all duration-500 ${sel ? 'opacity-100 translate-y-0 md:-translate-y-1/2' : 'opacity-0 pointer-events-none translate-y-4'}`}>
        {sel && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold opacity-60">{sel.rec ? `${sel.rec.primary_property_type || 'Building'} · ZIP ${String(sel.rec.zip_code || '').slice(0, 5)}` : 'Stylised building'}</span>
              <button onClick={() => api.current?.clear()} aria-label="Close" className="w-8 h-8 rounded-full grid place-items-center border border-black/15 hover:rotate-90 transition-transform"><X className="w-4 h-4" /></button>
            </div>
            {sel.rec ? (
              <>
                <h3 className="font-geist text-2xl md:text-[28px] leading-tight mt-3 line-clamp-2">{sel.rec.property_name || sel.rec.address}</h3>
                <p className="text-sm opacity-70 mt-1">{sel.rec.address}</p>
                <div className="grid grid-cols-2 gap-3 mt-5">
                  <div><p className="text-[11px] opacity-60">Yearly energy cost</p><p className="font-geist text-2xl">{f ? formatCurrency(f.totalAnnualCost) : '...'}</p></div>
                  <div><p className="text-[11px] opacity-60">Est. waste a year</p><p className="font-geist text-2xl" style={{ color: '#C9584A' }}>{f ? formatCurrency(f.savingsPotential) : '...'}</p></div>
                </div>
                {sel.pct != null && (
                  <div className="mt-4">
                    <p className="text-[11px] opacity-60">Uses more energy than {Math.round(sel.pct * 100)}% of similar buildings</p>
                    <div className="h-2 rounded-full mt-1.5 overflow-hidden flex">{ENERGY.map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}</div>
                    <div className="relative h-0"><span className="absolute -top-3.5 w-3 h-3 rounded-full border-2 border-[#292929] bg-white" style={{ left: `calc(${sel.pct * 100}% - 6px)` }} /></div>
                  </div>
                )}
                <dl className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-black/10 text-sm">
                  <div><dt className="text-[10px] opacity-60">Site EUI</dt><dd>{sel.rec.site_eui_kbtu_sq_ft}</dd></div>
                  <div><dt className="text-[10px] opacity-60">ENERGY STAR</dt><dd>{sel.rec.energy_star_score || 'n/a'}</dd></div>
                  <div><dt className="text-[10px] opacity-60">Floor area</dt><dd>{Number(sel.rec.gross_floor_area_buildings_sq_ft).toLocaleString()}</dd></div>
                </dl>
                <button onClick={() => sel.rec && onSelect?.(sel.rec)} className="mt-5 w-full h-11 rounded-full bg-[#1F2A24] text-[#F6F3EA] text-sm font-medium flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-transform">See the full plan <ArrowRight className="w-4 h-4" /></button>
                <p className="text-[10px] opacity-50 mt-3">Real {sel.rec.data_year} benchmarking record. Its place in this miniature is illustrative.</p>
              </>
            ) : (
              <>
                <h3 className="font-geist text-2xl mt-3">No benchmarking record</h3>
                <p className="text-sm opacity-70 mt-2">Smaller buildings don't have to report to the city. Estimate yours from four numbers on your utility bills.</p>
                <a href="#/small-business" className="inline-flex mt-5 h-11 px-5 rounded-full bg-[#1F2A24] text-[#F6F3EA] text-sm font-medium items-center gap-2">Estimate from bills <ArrowRight className="w-4 h-4" /></a>
              </>
            )}
          </>
        )}
      </aside>
    </div>
  );
}

export default CityHero;
