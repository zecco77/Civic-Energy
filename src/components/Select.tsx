import { Children, isValidElement, ReactNode, useEffect, useId, useMemo, useRef, useState, CSSProperties } from 'react';

/* A drop-in replacement for the native select in the Civic style: same props (value or defaultValue,
   onChange(e) with e.target.value, <option> children), a chevron with room to breathe,
   and a branded list instead of the operating system's menu. Keyboard: arrows, Home, End,
   Enter, Space, Escape and type-ahead. */

interface Opt { value: string; label: ReactNode; text: string; disabled?: boolean }
type Props = {
  value?: string | number; defaultValue?: string | number; onChange?: (e: { target: { value: string; name?: string; id?: string } }) => void;
  children?: ReactNode; className?: string; style?: CSSProperties; id?: string; name?: string; title?: string; disabled?: boolean;
  'aria-label'?: string; required?: boolean; [k: string]: any;
};

const textOf = (n: ReactNode): string => typeof n === 'string' || typeof n === 'number' ? String(n) : Array.isArray(n) ? n.map(textOf).join('') : isValidElement(n) ? textOf((n.props as any).children) : '';

function collect(children: ReactNode, out: Opt[] = []): Opt[] {
  Children.forEach(children, (c) => {
    if (!isValidElement(c)) return;
    const p: any = c.props;
    if (c.type === 'option') out.push({ value: String(p.value ?? textOf(p.children)), label: p.children, text: textOf(p.children), disabled: p.disabled });
    else if (p?.children) collect(p.children, out);
  });
  return out;
}

export function BrandSelect({ value, defaultValue, onChange, children, className = '', style, id, name, title, disabled, required, 'aria-label': ariaLabel, ...rest }: Props) {
  const opts = useMemo(() => collect(children), [children]);
  const [inner, setInner] = useState(String(defaultValue ?? opts[0]?.value ?? ''));
  const cur = value !== undefined ? String(value) : inner;
  const sel = Math.max(0, opts.findIndex((o) => o.value === cur));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(sel);
  const [up, setUp] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ s: '', t: 0 });
  const lid = useId();

  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [open]);
  useEffect(() => { if (open) list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' }); }, [open, active]);

  const show = () => {
    if (disabled) return;
    const r = root.current!.getBoundingClientRect();
    setUp(window.innerHeight - r.bottom < 300 && r.top > window.innerHeight - r.bottom);
    setActive(sel); setOpen(true);
  };
  const pick = (i: number) => {
    const o = opts[i]; if (!o || o.disabled) return;
    if (value === undefined) setInner(o.value);
    if (o.value !== cur) onChange?.({ target: { value: o.value, name, id } });
    setOpen(false);
    root.current?.querySelector('button')?.focus();
  };
  const move = (d: number) => setActive((a) => { let i = a; for (let n = 0; n < opts.length; n++) { i = (i + d + opts.length) % opts.length; if (!opts[i].disabled) return i; } return a; });
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!open) show(); else move(e.key === 'ArrowDown' ? 1 : -1); }
    else if (e.key === 'Home' && open) { e.preventDefault(); setActive(0); }
    else if (e.key === 'End' && open) { e.preventDefault(); setActive(opts.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open ? pick(active) : show(); }
    else if (e.key === 'Escape' || e.key === 'Tab') { setOpen(false); }
    else if (e.key.length === 1 && /\S/.test(e.key)) {
      const now = Date.now(); typed.current.s = (now - typed.current.t > 700 ? '' : typed.current.s) + e.key.toLowerCase(); typed.current.t = now;
      const i = opts.findIndex((o) => o.text.toLowerCase().startsWith(typed.current.s));
      if (i >= 0) { open ? setActive(i) : (value === undefined && setInner(opts[i].value), opts[i].value !== cur && onChange?.({ target: { value: opts[i].value, name, id } })); }
    }
  };

  // Keep the page's own box styles; drop width classes from the button, which sit on the wrapper.
  const widths = className.split(/\s+/).filter((c) => /^(w-|min-w-|max-w-|flex-|col-span|sm:w-|md:w-)/.test(c)).join(' ');
  const box = className.split(/\s+/).filter((c) => !/^(w-|min-w-|max-w-|flex-|col-span|appearance-none|sm:w-|md:w-)/.test(c)).join(' ');

  return (
    <div ref={root} className={`relative ${widths || (className.includes('w-full') ? 'w-full' : '')}`} style={style}>
      {name && <input type="hidden" name={name} value={cur} required={required} />}
      <button type="button" id={id} title={title} disabled={disabled} aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} aria-controls={lid}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={key} {...rest}
        className={`${box} w-full inline-flex items-center justify-between gap-3 text-left pr-3 cursor-pointer disabled:opacity-50`}>
        <span className="truncate">{opts[sel]?.label ?? ''}</span>
        <svg aria-hidden="true" viewBox="0 0 16 16" className={`w-3.5 h-3.5 shrink-0 opacity-60 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6l4 4 4-4" /></svg>
      </button>
      {open && (
        <ul ref={list} id={lid} role="listbox" aria-label={ariaLabel} tabIndex={-1}
          className={`absolute z-[70] left-0 min-w-full w-max max-w-[min(360px,90vw)] max-h-72 overflow-auto rounded-2xl border border-primary/15 bg-[#FBFAF4] p-1.5 shadow-[0_20px_40px_rgba(8,46,41,0.16)] ${up ? 'bottom-full mb-2' : 'top-full mt-2'}`}>
          {opts.map((o, i) => (
            <li key={o.value + i} data-i={i} role="option" aria-selected={i === sel} aria-disabled={o.disabled}
              onPointerEnter={() => setActive(i)} onClick={() => pick(i)}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-primary cursor-pointer select-none ${o.disabled ? 'opacity-40 cursor-default' : ''} ${i === active ? 'bg-primary/[0.06]' : ''}`}>
              <span className="w-4 shrink-0 text-[#FF7500]">{i === sel ? <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg> : null}</span>
              <span className={i === sel ? 'font-medium' : ''}>{o.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default BrandSelect;
