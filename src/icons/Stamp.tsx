import { useId, type CSSProperties, type ReactElement } from 'react';
import { NODES } from './nodes';

/*
  Civic stamp icons, after the postage-stamp reference: a perforated stamp in flat brand color,
  a hand-drawn cream line drawing, one filled part in the other brand color with a small offset
  shadow, and (on large stamps) a mono label and a slow loop. Orange and green alternate.
*/

export const ORANGE = '#FF7500';
export const GREEN = '#082E29';
const CREAM = '#FBF3E4';
type Tone = 'orange' | 'green';

const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
export const toneOf = (name: string, tone?: Tone): Tone => tone ?? (hash(name) % 2 ? 'green' : 'orange');

const closed = ([tag, a]: [string, Record<string, any>]) =>
  tag === 'rect' || tag === 'circle' || tag === 'ellipse' || tag === 'polygon' || (tag === 'path' && /z\s*$/i.test(String(a.d || '')));

function Shape({ node, ...extra }: { node: [string, Record<string, any>] } & Record<string, any>) {
  const [Tag, attrs] = node as [any, Record<string, any>];
  return <Tag {...attrs} {...extra} />;
}

/** The perforated outline: a rectangle with round bites along every edge. */
function Perforations({ w, h, r, gap, id }: { w: number; h: number; r: number; gap: number; id: string }) {
  const bites: ReactElement[] = [];
  const nx = Math.max(2, Math.round(w / gap)), ny = Math.max(2, Math.round(h / gap));
  for (let i = 0; i <= nx; i++) { const x = (i / nx) * w; bites.push(<circle key={`t${i}`} cx={x} cy={0} r={r} />, <circle key={`b${i}`} cx={x} cy={h} r={r} />); }
  for (let j = 1; j < ny; j++) { const y = (j / ny) * h; bites.push(<circle key={`l${j}`} cx={0} cy={y} r={r} />, <circle key={`r${j}`} cx={w} cy={y} r={r} />); }
  return (
    <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={w} height={h}>
      <rect x={0} y={0} width={w} height={h} fill="white" />
      <g fill="black">{bites}</g>
    </mask>
  );
}

function Glyph({ name, fill, shadow, line, width, offset }: { name: string; fill: string; shadow: string; line: string; width: number; offset: number }) {
  const nodes = NODES[name] || NODES.Star;
  const accent = nodes.findIndex(closed);
  return (
    <g fill="none" stroke={line} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      {accent >= 0 && (
        <g className="st-accent" stroke="none">
          <Shape node={nodes[accent]} fill={shadow} transform={`translate(${offset} ${offset})`} />
          <Shape node={nodes[accent]} fill={fill} />
        </g>
      )}
      {nodes.map((n, i) => <Shape key={i} node={n} />)}
    </g>
  );
}

/** Small stamp: a drop-in for an icon. Size comes from the className (w-4 h-4 and so on). */
export function MiniStamp({ name, className = '', style, title }: { name: string; className?: string; style?: CSSProperties; tone?: Tone; title?: string }) {
  // Small UI icons: the plain line glyph in the current text colour, no stamp around it.
  const nodes: [string, Record<string, any>][] = (NODES as any)[name] || [];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={`civic-icon ${className}`} style={style} aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}>
      {title && <title>{title}</title>}
      {nodes.map((n, k) => <Shape key={k} node={n} />)}
    </svg>
  );
}

/** Large stamp for concept cards: label, hand-drawn wobble and a slow loop on the filled part. */
export function Stamp({ name, label, tone, className = '', width = 132 }: { name: string; label?: string; tone?: Tone; className?: string; width?: number }) {
  const id = useId().replace(/:/g, '');
  const t = toneOf(name, tone);
  const bg = t === 'orange' ? ORANGE : GREEN;
  const fill = t === 'orange' ? GREEN : ORANGE;
  const shadow = t === 'orange' ? '#4A1E02' : '#01110E';
  const W = 120, H = 92;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={width} height={(width * H) / W} className={`civic-stamp civic-stamp-lg ${className}`} aria-hidden="true">
      <defs>
        <Perforations w={W} h={H} r={4.2} gap={10} id={`p${id}`} />
        <filter id={`w${id}`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="2">
            <animate attributeName="seed" values="2;5;8;3" dur="0.6s" calcMode="discrete" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale="1.1" />
        </filter>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill={bg} mask={`url(#p${id})`} />
      <g filter={`url(#w${id})`} transform={`translate(${(W - 24 * 2.5) / 2} ${label ? 8 : 16}) scale(2.5)`} className="st-art">
        <Glyph name={name} fill={fill} shadow={shadow} line={CREAM} width={1.05} offset={0.75} />
      </g>
      {label && (
        <text x={11} y={H - 11} fill={CREAM} fontFamily='"Geist Mono", ui-monospace, monospace' fontSize={7} letterSpacing={1} fontWeight={500}>
          {label.toUpperCase()}
        </text>
      )}
    </svg>
  );
}
