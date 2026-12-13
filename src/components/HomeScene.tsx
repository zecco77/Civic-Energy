import { useEffect, useMemo, useRef, useState, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw, Flame, Check, Plus, ArrowRight, ChevronDown } from '../icons';

/*
  "Your home": a Chicago bungalow drawn as a 2D blueprint that rises into a 3D cutaway.
  Red particles show where heat escapes. Installing an upgrade plays its install
  animation, slows the leaks it fixes and updates an estimate of the yearly bill.
  Savings figures follow ENERGY STAR and DOE guidance; assumptions are labelled.
*/

type UpKey = 'seal' | 'thermo' | 'ducts' | 'hpwh' | 'led' | 'heatpump';
type Up = { key: UpKey; name: string; short: string; source: string; diy: string; who: string; fixes: Partial<Record<Leak, number>> };
type Leak = 'attic' | 'windows' | 'door' | 'ducts';

const UPGRADES: Up[] = [
  { key: 'seal', name: 'Air sealing + attic insulation', short: 'Stops warm air escaping through the attic, windows and gaps.', source: 'ENERGY STAR estimates about 16% off heating and cooling costs in Chicago\'s climate zone.', diy: 'This week: feel for drafts at outlets, window trim and the attic hatch on a cold, windy day.', who: 'Insulation and weatherization contractor', fixes: { attic: 0.85, windows: 0.6, door: 0.8 } },
  { key: 'thermo', name: 'Smart thermostat', short: 'Turns heat down when you sleep or are out, automatically.', source: 'ENERGY STAR: about 8% of heating and cooling bills on average.', diy: 'This week: set the heat 7 to 10°F lower for 8 hours a day.', who: 'HVAC contractor or DIY', fixes: {} },
  { key: 'ducts', name: 'Duct sealing', short: 'Seals and insulates ducts running through the cold attic.', source: 'DOE: ducts in unheated spaces can lose up to 60% of heated air in the worst cases. Savings vary, so ask for a duct leakage test.', diy: 'This week: check that every vent is open and unblocked by furniture.', who: 'HVAC contractor', fixes: { ducts: 0.9 } },
  { key: 'hpwh', name: 'Heat pump water heater', short: 'Heats water with about a quarter of the energy of a standard electric tank.', source: 'ENERGY STAR: about $550 a year for a family of four, compared with a standard electric heater. Savings compared with gas are smaller.', diy: 'This week: set your water heater to 120°F.', who: 'Plumber or HVAC contractor', fixes: {} },
  { key: 'led', name: 'LED lighting', short: 'Same light, far less electricity, lasts years longer.', source: 'DOE: LEDs use at least 75% less energy than incandescent bulbs.', diy: 'Today: swap the five bulbs you use most.', who: 'DIY', fixes: {} },
  { key: 'heatpump', name: 'Cold-climate heat pump', short: 'One system for heating and cooling, when your furnace or AC is due.', source: 'Savings depend on your current system and on gas and electric prices, so get a quote.', diy: 'Plan ahead: note the age of your furnace and AC (look for the date on the label).', who: 'HVAC contractor', fixes: {} },
];

function estimate(bill: number, on: Set<UpKey>) {
  const hc0 = bill * 0.43; // DOE: heating and cooling are typically about 43% of a home utility bill
  const wh0 = bill * 0.12; // ENERGY STAR: water heating is about 12% of home energy
  const lt0 = bill * 0.05; // Civic assumption: lighting about 5% of the bill
  let hc = hc0, wh = wh0, lt = lt0;
  const per: Partial<Record<UpKey, number>> = {};
  if (on.has('seal')) { const s = hc * 0.16; per.seal = s; hc -= s; }
  if (on.has('thermo')) { const s = hc * 0.08; per.thermo = s; hc -= s; }
  if (on.has('hpwh')) { const s = wh * 0.7; per.hpwh = s; wh -= s; }
  if (on.has('led')) { const s = lt * 0.75; per.led = s; lt -= s; }
  return { total: bill - (hc0 - hc) - (wh0 - wh) - (lt0 - lt), saved: hc0 - hc + wh0 - wh + lt0 - lt, per };
}

const fmt = (n: number) => '$' + Math.round(n).toLocaleString();

export function HomeScene({ children }: { children?: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const api = useRef<{ setOn: (s: Set<UpKey>) => void; replay: () => void; setLeaks: (b: boolean) => void; install: (k: UpKey) => void } | null>(null);
  const [on, setOn] = useState<Set<UpKey>>(new Set());
  const [bill, setBill] = useState(2400);
  const [leaks, setLeaks] = useState(true);
  const [open, setOpen] = useState<UpKey | null>('seal');
  const [stage, setStage] = useState('Blueprint');
  const [sheet, setSheet] = useState(false);
  const est = useMemo(() => estimate(bill, on), [bill, on]);
  const [shown, setShown] = useState(est.total);

  // count the bill up or down smoothly
  useEffect(() => {
    let raf = 0; const from = shown, to = est.total, s = performance.now();
    const tick = (t: number) => { const k = Math.min(1, (t - s) / 700); setShown(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [est.total]);

  useEffect(() => {
    if (!canvasRef.current || !wrap.current) return;
    const canvas = canvasRef.current, host = wrap.current;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mobile = matchMedia('(max-width: 900px)').matches;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#F4F0E8');
    const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 600);
    const TOP = { pos: new THREE.Vector3(0.01, 92, 0.6), target: new THREE.Vector3(0, 0, 0) };
    const VIEW = { pos: new THREE.Vector3(-54, 44, -58), target: new THREE.Vector3(0, 5, 1) };
    camera.position.copy(TOP.pos);
    const controls = new OrbitControls(camera, canvas);
    Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, enableZoom: false, enablePan: false, maxPolarAngle: 1.35, rotateSpeed: 0.55, enabled: false });
    controls.target.copy(TOP.target);
    controls.touches = { ONE: -1 as unknown as THREE.TOUCH, TWO: THREE.TOUCH.DOLLY_ROTATE };
    scene.add(new THREE.HemisphereLight(0xffffff, 0xE6D9C4, 1.8));
    const sun = new THREE.DirectionalLight(0xFFF2DD, 2.2); sun.position.set(-40, 70, -30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 200 }); sun.shadow.bias = -0.0005; scene.add(sun);

    const ramp = new THREE.DataTexture(new Uint8Array([150, 205, 240, 255]), 4, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
    const mats: Record<string, THREE.MeshToonMaterial> = {};
    const mat = (c: string, o: Partial<THREE.MeshToonMaterialParameters> = {}) => { const k = c + JSON.stringify(o); return mats[k] ||= new THREE.MeshToonMaterial({ color: c, gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...o }); };
    const ink = new THREE.LineBasicMaterial({ color: '#292929', transparent: true, opacity: 0.75 });
    const inkSoft = new THREE.LineBasicMaterial({ color: '#292929', transparent: true, opacity: 0.3 });
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const boxEdges = new THREE.EdgesGeometry(box);
    const mesh = (parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, color: string, opts: { edges?: boolean; o?: Partial<THREE.MeshToonMaterialParameters> } = {}) => {
      const m = new THREE.Mesh(box, mat(color, opts.o)); m.position.set(x, y, z); m.scale.set(w, h, d); m.castShadow = true; m.receiveShadow = true; parent.add(m);
      if (opts.edges !== false) { const l = new THREE.LineSegments(boxEdges, ink); m.add(l); }
      return m;
    };

    // site
    const site = new THREE.Group(); scene.add(site);
    mesh(site, 0, -1.2, 1.5, 26, 1.2, 40, '#CDBA9C');
    mesh(site, 0, -0.2, 1.5, 26, 0.2, 40, '#C6D9AE', { edges: false });
    mesh(site, 0, -0.18, -15.5, 26, 0.22, 3, '#E9E0CC');
    mesh(site, 7.6, -0.18, 2, 2.2, 0.22, 26, '#E9E0CC');

    // blueprint (2D) lines: exterior and interior walls, drawn progressively
    const W = 5, Z0 = -11, Z1 = 11, WALL_H = 4.6;
    const ext: [number, number, number, number][] = [[-W, Z0, W, Z0], [W, Z0, W, Z1], [W, Z1, -W, Z1], [-W, Z1, -W, Z0]];
    const inner: [number, number, number, number][] = [[-W, -4, -2, -4], [-0.6, -4, W, -4], [0.5, -4, 0.5, -1.2], [0.5, 0.2, 0.5, 11], [-W, 2, -1.6, 2], [-0.4, 2, 0.5, 2], [0.5, 1.5, 3.2, 1.5], [4.4, 1.5, W, 1.5], [0.5, 4.5, 2.2, 4.5], [3.4, 4.5, W, 4.5]];
    const bay: [number, number, number, number][] = [[-2.5, Z0, -2, Z0 - 1.3], [-2, Z0 - 1.3, 2, Z0 - 1.3], [2, Z0 - 1.3, 2.5, Z0]];
    const bpPts: number[] = [];
    for (const [a, b, c, d] of [...ext, ...bay, ...inner]) bpPts.push(a, 0.03, b, c, 0.03, d);
    // dimension ticks
    for (const z of [Z0, Z1]) bpPts.push(-W - 1.6, 0.03, z, -W - 0.6, 0.03, z);
    bpPts.push(-W - 1.1, 0.03, Z0, -W - 1.1, 0.03, Z1, -W, 0.03, Z1 + 1.1, W, 0.03, Z1 + 1.1, -W, 0.03, Z1 + 0.6, -W, 0.03, Z1 + 1.6, W, 0.03, Z1 + 0.6, W, 0.03, Z1 + 1.6);
    const bpGeo = new THREE.BufferGeometry(); bpGeo.setAttribute('position', new THREE.Float32BufferAttribute(bpPts, 3));
    const bpMat = new THREE.LineBasicMaterial({ color: '#2E4A7A', transparent: true, opacity: 0.9 });
    const blueprint = new THREE.LineSegments(bpGeo, bpMat); scene.add(blueprint);
    const bpCount = bpPts.length / 3;
    // blueprint grid paper
    const gridPts: number[] = []; for (let x = -13; x <= 13; x += 1) gridPts.push(x, 0.01, -18, x, 0.01, 21); for (let z = -18; z <= 21; z += 1) gridPts.push(-13, 0.01, z, 13, 0.01, z);
    const gridGeo = new THREE.BufferGeometry(); gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
    const gridMat = new THREE.LineBasicMaterial({ color: '#2E4A7A', transparent: true, opacity: 0.12 });
    const grid = new THREE.LineSegments(gridGeo, gridMat); scene.add(grid);

    // house (3D): walls rise from the blueprint
    const house = new THREE.Group(); scene.add(house);
    const walls: THREE.Mesh[] = [];
    const wall = (x0: number, z0: number, x1: number, z1: number, t: number, col: string, h = WALL_H) => {
      const len = Math.hypot(x1 - x0, z1 - z0); const m = mesh(house, (x0 + x1) / 2, 0, (z0 + z1) / 2, x0 === x1 ? t : len + t, h, x0 === x1 ? len + t : t, col);
      m.userData.h = h; m.scale.y = 0.001; walls.push(m); return m;
    };
    // exterior brick walls; the front-left wall is left low so you can see inside (a cutaway)
    wall(W, Z0, W, Z1, 0.35, '#D98B70'); wall(W, Z1, -W, Z1, 0.35, '#D98B70');
    wall(-W, Z1, -W, Z0, 0.35, '#D98B70', 1.2); wall(-W, Z0, -2.5, Z0, 0.35, '#D98B70', 1.2); wall(2.5, Z0, W, Z0, 0.35, '#D98B70', 1.2);
    for (const [a, b, c, d] of bay) wall(a, b, c, d, 0.3, '#BE765E', 1.2);
    for (const [a, b, c, d] of inner) wall(a, b, c, d, 0.14, '#F3EBDD', 3.6);
    // floor
    const floor = mesh(house, 0, 0, 0, W * 2, 0.12, Z1 - Z0, '#E2C9A0', { edges: false }); floor.scale.y = 0.001; floor.visible = false; floor.userData.h = 0.12; walls.push(floor);
    // windows: glass panes on the walls that are full height
    const windows: THREE.Mesh[] = [];
    const glassMat = mat('#A9C8DA', { transparent: true, opacity: 0.75 });
    const win = (x: number, z: number, w: number, d: number) => { const m = new THREE.Mesh(box, glassMat); m.position.set(x, 1.4, z); m.scale.set(w, 1.9, d); m.add(new THREE.LineSegments(boxEdges, ink)); m.visible = false; house.add(m); windows.push(m); return m; };
    for (const z of [-8, -1, 6, 9.5]) win(W + 0.05, z, 0.45, 1.6);
    win(-1.5, Z1 + 0.05, 1.8, 0.45); win(2.6, Z1 + 0.05, 1.4, 0.45);
    // furniture
    const furn = new THREE.Group(); house.add(furn);
    mesh(furn, -2.5, 0.12, -8.5, 4, 0.9, 1.4, '#8EAD83'); mesh(furn, 2.6, 0.12, -6.8, 1.6, 0.5, 1.6, '#B08A62');
    mesh(furn, -2.3, 0.12, -0.8, 2.6, 0.8, 1.6, '#B08A62');
    mesh(furn, 2.8, 0.12, -1.8, 2.4, 0.6, 3, '#F0E6D2'); mesh(furn, 2.8, 0.12, 8, 2.4, 0.6, 3, '#F0E6D2');
    mesh(furn, -4.3, 0.12, 6.5, 1.1, 1.0, 8, '#E3D7C3'); mesh(furn, 2.0, 0.12, 3, 1.2, 0.5, 2.2, '#FFFDF7');
    furn.visible = false;
    // attic floor and roof
    const atticY = WALL_H + 0.12;
    const atticFloor = mesh(house, 0, WALL_H, 0, W * 2 + 0.4, 0.12, Z1 - Z0 + 0.4, '#CDBA9C'); atticFloor.visible = false;
    const roofGeo = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0);
    const roofMat = mat('#6E6E6E', { transparent: true, opacity: 0.22, depthWrite: false });
    const roof = new THREE.Mesh(roofGeo, roofMat); roof.position.set(0, atticY, 0); roof.scale.set(W * 2 + 1.6, 4.2, Z1 - Z0 + 1.6);
    roof.add(new THREE.LineSegments(new THREE.EdgesGeometry(roofGeo), ink)); roof.visible = false; house.add(roof);
    const chimney = mesh(house, 3, atticY, 6, 1, 3.6, 1, '#BE765E'); chimney.visible = false;

    // upgrade visuals
    const insul = new THREE.Group(); house.add(insul);
    const batts: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) { const m = mesh(insul, 0, atticY, Z0 + 1.1 + i * 2.2, W * 2 - 0.4, 0.9, 2.0, '#F2D46B'); m.scale.y = 0.001; m.visible = false; batts.push(m); }
    const ducts = new THREE.Group(); house.add(ducts);
    const ductMat = mat('#A2A2A2'); const ductFoil = mat('#D9DDE2');
    const ductMeshes: THREE.Mesh[] = [];
    for (const x of [-2.4, 2.4]) { const g = new THREE.CylinderGeometry(0.35, 0.35, Z1 - Z0 - 3, 12).rotateX(Math.PI / 2); const m = new THREE.Mesh(g, ductMat); m.position.set(x, atticY + 1.3, 0); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 40), inkSoft)); ducts.add(m); ductMeshes.push(m); }
    ducts.visible = false;
    const thermo = mesh(house, -1.2, 2.2, -4 - 0.1, 0.5, 0.6, 0.12, '#FFFDF7'); thermo.visible = false;
    const thermoScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ color: '#8EAD83' })); thermoScreen.position.set(0, 0.5, -0.6); thermoScreen.rotation.y = Math.PI; thermo.add(thermoScreen);
    const oldTank = mesh(house, -4.2, 0.12, 10.1, 1.0, 2.6, 1.0, '#8A8A8A'); oldTank.visible = false;
    const newTank = mesh(house, -4.2, 0.12, 10.1, 1.1, 2.9, 1.1, '#FFFDF7'); newTank.scale.y = 0.001; newTank.visible = false;
    const hp = new THREE.Group(); hp.position.set(7.4, 12, 7.5); hp.visible = false; scene.add(hp);
    mesh(hp, 0, 0, 0, 1.6, 1.8, 2.6, '#FFFDF7');
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 16).rotateZ(Math.PI / 2), mat('#4A4A50')); fan.position.set(0.82, 0.95, 0); hp.add(fan);
    const bulbs: THREE.Mesh[] = []; const bulbMat = new THREE.MeshBasicMaterial({ color: '#F2A65A' });
    for (const [x, z] of [[0, -7.5], [-2.3, -1], [2.7, -1.3], [-2.3, 6.5], [2.7, 7.8], [2.7, 3]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), bulbMat); b.position.set(x, 3.4, z); b.visible = false; house.add(b); bulbs.push(b); }
    const sealLines: THREE.LineSegments[] = [];
    const sealMat = new THREE.LineBasicMaterial({ color: '#E0574A' });
    windows.forEach((w) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.15, 1.12, 1.15)), sealMat); w.add(l); sealLines.push(l); });

    // heat leak particles
    const N = mobile ? 380 : 700;
    const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), src: Leak[] = [];
    const SRC_W: Record<Leak, number> = { attic: 0.45, windows: 0.3, door: 0.1, ducts: 0.15 };
    const keys = Object.keys(SRC_W) as Leak[];
    const spawn = (i: number) => {
      let r = Math.random(), s: Leak = 'attic'; for (const k of keys) { r -= SRC_W[k]; if (r <= 0) { s = k; break; } } src[i] = s;
      let x = 0, y = 0, z = 0, vx = 0, vy = 0, vz = 0;
      if (s === 'attic') { x = (Math.random() - 0.5) * W * 2; z = Z0 + Math.random() * (Z1 - Z0); y = atticY + 0.3; vy = 1.4 + Math.random(); vx = (Math.random() - 0.5) * 0.3; vz = (Math.random() - 0.5) * 0.3; }
      else if (s === 'windows') { const w = windows[Math.floor(Math.random() * windows.length)]; x = w.position.x; z = w.position.z; y = 0.8 + Math.random() * 1.8; const out = Math.abs(x) > W - 0.2 ? Math.sign(x) : 0; vx = out * (0.9 + Math.random() * 0.5); vz = out ? (Math.random() - 0.5) * 0.4 : 0.9 + Math.random() * 0.5; vy = 0.4 + Math.random() * 0.3; }
      else if (s === 'door') { x = (Math.random() - 0.5) * 3.2; z = Z0 - 1.3; y = 0.3 + Math.random() * 1.2; vz = -(0.8 + Math.random() * 0.5); vy = 0.35; }
      else { const d = ductMeshes[Math.floor(Math.random() * 2)]; x = d.position.x; z = (Math.random() - 0.5) * (Z1 - Z0 - 4); y = d.position.y; vx = (Math.random() - 0.5) * 0.6; vy = 0.9 + Math.random() * 0.4; vz = (Math.random() - 0.5) * 0.6; }
      pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); life[i] = 1.8 + Math.random() * 1.6;
    };
    for (let i = 0; i < N; i++) { spawn(i); life[i] *= Math.random(); }
    const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(224,87,74,1)'); g.addColorStop(0.5, 'rgba(242,140,90,0.55)'); g.addColorStop(1, 'rgba(242,140,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();
    const pMat = new THREE.PointsMaterial({ size: 1.5, map: dot, transparent: true, depthWrite: false, opacity: 0 });
    const points = new THREE.Points(pGeo, pMat); scene.add(points);
    const leakRate: Record<Leak, number> = { attic: 1, windows: 1, door: 1, ducts: 1 };

    // labels (HTML)
    const ROOMS: [string, number, number][] = [['Living room', 0, -7.5], ['Dining', -2.3, -1], ['Bedroom', 2.7, -1.3], ['Kitchen', -2.3, 6.5], ['Bath', 2.7, 3], ['Bedroom', 2.7, 7.8]];
    const labelsEl = labelsRef.current; const labelEls: HTMLSpanElement[] = [];
    if (labelsEl) { labelsEl.innerHTML = ''; ROOMS.forEach(([t]) => { const s = document.createElement('span'); s.className = 'civic-room'; s.textContent = t; labelsEl.appendChild(s); labelEls.push(s); }); }

    // timeline
    let t = reduce ? 10 : 0; let playing = true;
    const smooth = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
    let leaksOn = true;
    let state = new Set<UpKey>();
    const installAnim: Partial<Record<UpKey, number>> = {};
    let lastStage = '';
    const applyBuild = () => {
      bpGeo.setDrawRange(0, Math.floor(bpCount * smooth(0, 1.6, t)));
      const rise = smooth(1.7, 3.6, t);
      walls.forEach((m, i) => { const k = smooth(1.7 + i * 0.03, 2.9 + i * 0.03, t); m.scale.y = Math.max(0.001, m.userData.h * k); });
      const built = rise > 0.98; floor.visible = rise > 0.05;
      windows.forEach((w) => (w.visible = built)); furn.visible = rise > 0.6;
      const roofK = smooth(3.6, 4.4, t); atticFloor.visible = roofK > 0; roof.visible = roofK > 0; chimney.visible = roofK > 0; ducts.visible = roofK > 0.5;
      roof.position.y = atticY + (1 - roofK) * 8; roofMat.opacity = 0.22 * roofK;
      bpMat.opacity = 0.9 - 0.6 * rise; gridMat.opacity = 0.12 * (1 - rise * 0.6);
      thermo.visible = built; oldTank.visible = built && !state.has('hpwh'); newTank.visible = built && state.has('hpwh'); bulbs.forEach((b) => (b.visible = built));
      const cam = smooth(1.5, 4.0, t);
      if (playing) { camera.position.lerpVectors(TOP.pos, VIEW.pos, cam); controls.target.lerpVectors(TOP.target, VIEW.target, cam); }
      const st = t < 1.7 ? 'Blueprint' : t < 3.6 ? 'Building in 3D' : t < 4.6 ? 'Adding the roof' : 'Where your heat goes';
      if (st !== lastStage) { lastStage = st; setStage(st); }
      if (t > 4.6 && playing) { playing = false; controls.enabled = true; }
    };

    const setOnFn = (s: Set<UpKey>) => {
      const added = [...s].filter((k) => !state.has(k)); state = new Set(s);
      added.forEach((k) => (installAnim[k] = 0));
      (Object.keys(leakRate) as Leak[]).forEach((k) => { let r = 1; UPGRADES.forEach((u) => { if (state.has(u.key) && u.fixes[k]) r *= 1 - u.fixes[k]!; }); leakRate[k] = r; });
      hp.visible = state.has('heatpump'); if (!state.has('heatpump')) hp.position.y = 12;
      batts.forEach((b) => { b.visible = state.has('seal'); if (!state.has('seal')) b.scale.y = 0.001; });
      sealLines.forEach((l) => (l.material = state.has('seal') ? new THREE.LineBasicMaterial({ color: '#6BC48A' }) : sealMat));
      ductMeshes.forEach((d) => (d.material = state.has('ducts') ? ductFoil : ductMat));
      bulbMat.color.set(state.has('led') ? '#FFFFFF' : '#F2A65A');
      thermoScreen.material = new THREE.MeshBasicMaterial({ color: state.has('thermo') ? '#6BC48A' : '#8EAD83' });
      newTank.scale.y = state.has('hpwh') ? newTank.scale.y : 0.001;
    };
    api.current = {
      setOn: setOnFn,
      replay: () => { t = 0; playing = true; controls.enabled = false; },
      setLeaks: (b) => { leaksOn = b; },
      install: (k) => { installAnim[k] = 0; },
    };

    const resize = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 700 ? 46 : 30; if (w >= 900) camera.setViewOffset(w, h, 170, -h * 0.04, w, h); else camera.setViewOffset(w, h, 0, -h * 0.06, w, h); camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize); ro.observe(host); resize();
    let visible = true; const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(host);
    let raf = 0, last = performance.now();
    const v = new THREE.Vector3();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!visible) return;
      if (t < 6) { t += dt; applyBuild(); }
      // install animations
      for (const k of Object.keys(installAnim) as UpKey[]) {
        const a = (installAnim[k] = Math.min(1, installAnim[k]! + dt / 1.4));
        if (k === 'seal') batts.forEach((b, i) => { b.scale.y = Math.max(0.001, 0.9 * smooth(i * 0.06, i * 0.06 + 0.4, a)); });
        if (k === 'hpwh') { newTank.visible = true; oldTank.visible = a < 0.4; oldTank.scale.y = 2.6 * (1 - smooth(0, 0.4, a)); newTank.scale.y = Math.max(0.001, 2.9 * smooth(0.35, 1, a)); }
        if (k === 'heatpump') { hp.position.y = 12 * (1 - smooth(0, 1, a)) * (1 - smooth(0, 1, a)); }
        if (k === 'thermo') { const f = 1 + 0.8 * Math.sin(a * Math.PI); thermo.scale.set(0.5 * f, 0.6 * f, 0.12 * f); }
        if (k === 'led') bulbs.forEach((b) => b.scale.setScalar(1 + 1.2 * Math.sin(a * Math.PI)));
        if (k === 'ducts') ductMeshes.forEach((d) => d.scale.setScalar(1 + 0.25 * Math.sin(a * Math.PI)));
        if (a >= 1) { delete installAnim[k]; thermo.scale.set(0.5, 0.6, 0.12); }
      }
      if (hp.visible) fan.rotation.x += dt * 8;
      // particles
      const show = t > 4.4 && leaksOn;
      pMat.opacity += ((show ? 0.9 : 0) - pMat.opacity) * Math.min(1, dt * 3);
      for (let i = 0; i < N; i++) {
        life[i] -= dt; if (life[i] <= 0) spawn(i);
        const k = i * 3; const rate = leakRate[src[i]];
        // particles from fixed leaks fade: send them below the ground
        if (Math.random() > rate && life[i] > 1.5) { pos[k + 1] = -50; continue; }
        pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
      }
      pGeo.attributes.position.needsUpdate = true;
      controls.update();
      renderer.render(scene, camera);
      const w = host.clientWidth, h = host.clientHeight;
      labelEls.forEach((el, i) => { v.set(ROOMS[i][1], t < 3.6 ? 0.2 : 1.2, ROOMS[i][2]).project(camera); el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%,-50%)`; el.style.opacity = t > 0.8 ? '1' : '0'; });
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose(); renderer.dispose(); Object.values(mats).forEach((m) => m.dispose()); box.dispose(); boxEdges.dispose(); bpGeo.dispose(); gridGeo.dispose(); pGeo.dispose(); dot.dispose(); api.current = null; };
  }, []);

  useEffect(() => { api.current?.setOn(on); }, [on]);
  useEffect(() => { api.current?.setLeaks(leaks); }, [leaks]);

  const toggle = (k: UpKey) => setOn((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const pctSaved = est.saved / bill;

  return (
    <div ref={wrap} className="relative w-full h-full overflow-hidden text-[#292929]" style={{ background: '#F4F0E8' }}>
      <style>{`.civic-room{position:absolute;left:0;top:0;font:600 11px Inter,sans-serif;color:#2E4A7A;background:rgba(255,253,247,.8);padding:2px 7px;border-radius:8px;white-space:nowrap;transition:opacity .6s;pointer-events:none}`}</style>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block outline-none" style={{ touchAction: 'pan-y', cursor: 'grab' }} aria-label="3D cutaway of a Chicago bungalow showing where heat escapes and which upgrades fix it" />
      <div ref={labelsRef} className="absolute inset-0 pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-[40%] pointer-events-none" style={{ background: 'linear-gradient(#F4F0E8 30%, rgba(244,240,232,0.8) 60%, transparent)' }} />
      <div className="absolute inset-x-0 top-0 pointer-events-none">{children}</div>

      {/* stage + tools */}
      <div className="absolute left-4 md:left-8 bottom-[7.5rem] md:bottom-8 flex flex-col gap-2 items-start">
        <span className="px-3 py-1.5 rounded-full bg-[#FFFDF7]/85 backdrop-blur border border-white/70 shadow text-[12px] font-semibold"><span className="inline-block w-1.5 h-1.5 rounded-full bg-[#D98B70] mr-2 align-middle animate-pulse" />{stage}</span>
        <div className="flex gap-2">
          <button onClick={() => api.current?.replay()} className="h-9 px-3 rounded-full bg-[#FFFDF7]/85 backdrop-blur border border-white/70 shadow text-[13px] font-medium flex items-center gap-1.5"><RotateCcw className="w-3.5 h-3.5" /> Replay</button>
          <button aria-pressed={leaks} onClick={() => setLeaks(!leaks)} className={`h-9 px-3 rounded-full border shadow text-[13px] font-medium flex items-center gap-1.5 ${leaks ? 'bg-[#292929] text-[#FFFDF7] border-transparent' : 'bg-[#FFFDF7]/85 border-white/70'}`}><Flame className="w-3.5 h-3.5" /> Heat leaks</button>
        </div>
        <p className="hidden md:block text-[11px] text-[#292929]/60 max-w-[260px]">Red dots show where heat escapes on a cold day. Drag to turn the house.</p>
      </div>

      {/* bill meter */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-4 md:bottom-8 w-[min(92vw,420px)] rounded-[24px] bg-[#FFFDF7]/88 backdrop-blur-xl border border-white/70 shadow-xl px-5 py-4">
        <div className="flex items-end justify-between gap-3">
          <div><p className="text-[11px] font-semibold opacity-60">Estimated yearly energy bill</p><p className="font-geist text-3xl tabular-nums">{fmt(shown)}</p></div>
          <div className="text-right"><p className="text-[11px] font-semibold opacity-60">Saved</p><p className="font-geist text-xl tabular-nums" style={{ color: '#4F8A5B' }}>{fmt(est.saved)} <span className="text-sm opacity-70">({Math.round(pctSaved * 100)}%)</span></p></div>
        </div>
        <label className="flex items-center gap-3 mt-3 text-[11px] opacity-80">
          <span className="whitespace-nowrap">Your bill today</span>
          <input type="range" min={1200} max={6000} step={100} value={bill} onChange={(e) => setBill(Number(e.target.value))} className="flex-1 accent-[#292929]" aria-label="Your yearly energy bill" />
          <span className="tabular-nums w-14 text-right font-semibold">{fmt(bill)}</span>
        </label>
      </div>

      {/* upgrades panel: right on desktop, bottom sheet on mobile */}
      <button onClick={() => setSheet(!sheet)} className={`md:hidden absolute z-20 right-4 h-10 px-4 rounded-full bg-[#292929] text-[#FFFDF7] text-[13px] font-medium shadow-lg flex items-center gap-2 ${sheet ? 'top-[34%]' : 'bottom-[8.2rem]'}`}>Upgrades ({on.size}) <ChevronDown className={`w-4 h-4 transition-transform ${sheet ? '' : 'rotate-180'}`} /></button>
      <aside className={`absolute z-10 rounded-[28px] bg-[#FFFDF7]/88 backdrop-blur-2xl border border-white/70 shadow-2xl p-4 overflow-y-auto transition-all duration-500
        left-3 right-3 bottom-3 max-h-[62%] md:left-auto md:right-6 md:top-[22%] md:bottom-auto md:w-[340px] md:max-h-[70%]
        ${sheet ? 'opacity-100 translate-y-0' : 'opacity-0 pointer-events-none translate-y-6 md:opacity-100 md:pointer-events-auto md:translate-y-0'}`}>
        <p className="px-2 pt-1 text-[11px] font-semibold opacity-60">Install upgrades and watch the leaks stop</p>
        <ul className="mt-2 space-y-1">
          {UPGRADES.map((u) => {
            const isOn = on.has(u.key), isOpen = open === u.key, s = est.per[u.key];
            return (
              <li key={u.key} className={`rounded-2xl transition-colors ${isOpen ? 'bg-black/[0.04]' : ''}`}>
                <div className="flex items-center gap-2 p-2">
                  <button onClick={() => toggle(u.key)} aria-pressed={isOn} aria-label={`${isOn ? 'Remove' : 'Install'} ${u.name}`} className={`w-8 h-8 shrink-0 rounded-full grid place-items-center border transition-all ${isOn ? 'bg-[#4F8A5B] border-transparent text-white scale-105' : 'border-[#292929]/25 hover:border-[#292929]/60'}`}>{isOn ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}</button>
                  <button onClick={() => setOpen(isOpen ? null : u.key)} className="flex-1 text-left min-w-0">
                    <span className="block text-[14px] font-medium leading-tight">{u.name}</span>
                    <span className="block text-[11px] opacity-60">{s ? `About ${fmt(s)} a year` : u.key === 'ducts' || u.key === 'heatpump' ? 'Savings vary, get a test or quote' : 'Tap + to estimate'}</span>
                  </button>
                </div>
                {isOpen && (
                  <div className="px-3 pb-3 text-[12.5px] leading-relaxed">
                    <p>{u.short}</p>
                    <p className="opacity-60 mt-1.5">{u.source}</p>
                    <p className="mt-2"><span className="font-semibold">Start now.</span> {u.diy.replace(/^[^:]+:\s*/, '')}</p>
                    <p className="mt-1"><span className="font-semibold">Who installs it:</span> {u.who}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-3 rounded-2xl bg-[#292929] text-[#FFFDF7] p-4">
          <p className="text-[11px] font-semibold opacity-70">Your next three steps</p>
          <ol className="mt-2 space-y-1.5 text-[12.5px] list-decimal pl-4">
            <li>Ask ComEd and Peoples Gas (or Nicor Gas) about a home energy assessment and current rebates.</li>
            <li>Seal and insulate first, so any new equipment can be smaller.</li>
            <li>Get two quotes from license-checked contractors.</li>
          </ol>
          <div className="flex gap-2 mt-3">
            <Link to="/small-business" className="flex-1 h-10 rounded-full bg-[#FFFDF7] text-[#292929] text-[13px] font-medium flex items-center justify-center gap-1.5">Estimate from my bills <ArrowRight className="w-3.5 h-3.5" /></Link>
            <Link to="/contractors" className="h-10 px-3 rounded-full border border-white/30 text-[13px] flex items-center">Contractors</Link>
          </div>
        </div>
        <p className="text-[10px] opacity-50 mt-3 px-1">Estimates assume heating and cooling are about 43% of the bill (DOE), water heating about 12% (ENERGY STAR) and lighting about 5% (Civic assumption). Your home will differ.</p>
      </aside>
    </div>
  );
}

export default HomeScene;
