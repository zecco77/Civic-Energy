import { useEffect, useRef, useState } from 'react';

// Each figure loads on demand: its generated card and its live code.
const FIGURES: Record<string, () => Promise<[any, any]>> = {
  platform: () => Promise.all([import('./gen/platform'), import('./live/platform')]),
  data: () => Promise.all([import('./gen/data'), import('./live/data')]),
  pricing: () => Promise.all([import('./gen/pricing'), import('./live/pricing')]),
  about: () => Promise.all([import('./gen/about'), import('./live/about')]),
  contractors: () => Promise.all([import('./gen/contractors'), import('./live/contractors')]),
  smallbiz: () => Promise.all([import('./gen/smallbiz'), import('./live/smallbiz')]),
  agreement: () => Promise.all([import('./gen/agreement'), import('./live/agreement')]),
  blog: () => Promise.all([import('./gen/blog'), import('./live/blog')]),
  careers: () => Promise.all([import('./gen/careers'), import('./live/careers')]),
  team: () => Promise.all([import('./gen/team'), import('./live/team')]),
  methodology: () => Promise.all([import('./gen/methodology'), import('./live/methodology')]),
};

export const hasFigure = (name?: string) => !!name && name in FIGURES;

export function IsoFigure({ name }: { name: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState('');
  const mod = useRef<[any, any] | null>(null);
  useEffect(() => {
    let alive = true;
    FIGURES[name]?.().then((m) => { if (alive) { mod.current = m; setHtml(m[0].html); } });
    return () => { alive = false; };
  }, [name]);
  useEffect(() => {
    if (!html || !host.current || !mod.current) return;
    const stage = host.current.querySelector('.iso-stage') as HTMLElement;
    const out = host.current.querySelector('[data-readout]') as HTMLElement;
    const say = (t: string) => { if (out && out.textContent !== t) out.textContent = t; stage.setAttribute('aria-valuetext', t); };
    return mod.current[1].mount(stage, say, mod.current[0].data);
  }, [html]);
  return <div ref={host} className="iso" data-theme="civic" dangerouslySetInnerHTML={{ __html: html }} />;
}
