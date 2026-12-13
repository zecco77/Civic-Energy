import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Logo } from './Logo';

/* Site footer: brand and link columns inside side rails, a sky band with the
   wordmark cut large in white, then the copyright row. */

const COLS: [string, [string, string][]][] = [
  ['Product', [['Small business & home', '/small-business'], ['Solutions', '/solutions'], ['Platform', '/platform'], ['Pricing', '/pricing']]],
  ['Tools', [['Team workspace', '/workspace'], ['Developers API', '/developers'], ['ROI calculator', '/tools/roi'], ['Benchmarking checklist', '/tools/benchmarking-checklist'], ['Opportunity pipeline', '/portfolios?view=pipeline'], ['Data sources', '/data-sources']]],
  ['Company', [['About', '/about'], ['Team', '/team'], ['Why Civic', '/why-civic'], ['Blog', '/blog'], ['Contact', '/contact']]],
  ['Resources', [['Savings agreement', '/agreement'], ['Chicago report', '/resources/chicago-report'], ['Accuracy', '/accuracy'], ['Privacy', '/privacy'], ['Terms', '/terms']]],
  ['Connect', [['Email', 'mailto:zecco@civic-energy.com'], ['Medium', 'https://medium.com/@zecci77']]],
];

export function Footer() {
  const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <footer className="text-primary border-t border-primary/10" style={{ background: '#F6F5EC' }}>
      <div className="max-w-6xl mx-auto border-x border-primary/10">
        <div className="grid lg:grid-cols-[0.9fr_2.6fr] gap-12 px-6 md:px-10 py-16 md:py-20">
          <div>
            <Link to="/" aria-label="Civic Energy home"><Logo className="h-9 w-auto" /></Link>
            <p className="font-geist text-2xl md:text-[26px] tracking-tight leading-snug mt-6 max-w-xs">Turning public data into private savings.</p>
            <Link to="/resources" className="inline-flex items-center gap-2.5 mt-6 rounded-full border border-primary/15 bg-white/70 px-4 py-2 text-sm hover:border-primary/35 transition-colors">
              <span className="w-2 h-2 rounded-full" style={{ background: '#4F8A5B' }} />Early access · Chicago
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-6">
            {COLS.map(([h, links]) => (
              <div key={h}>
                <p className="font-geist-mono text-[11px] uppercase tracking-[0.16em]">{h}</p>
                <ul className="mt-5 space-y-3">
                  {links.map(([l, to]) => (
                    <li key={l}>{to.startsWith('/') ? <Link to={to} className="text-[14px] text-primary/60 hover:text-primary transition-colors">{l}</Link> : <a href={to} target={to.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="text-[14px] text-primary/60 hover:text-primary transition-colors">{l}</a>}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="relative overflow-hidden border-y border-primary/10 aspect-[5/2] md:aspect-[5/2]">
          <motion.img src="./footer-sky.jpg" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" initial={still ? false : { scale: 1.1 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ duration: 2.4, ease: [0.2, 0.8, 0.2, 1] }} />
          <motion.svg viewBox="0 0 1000 300" className="absolute inset-x-[4%] bottom-[6%] w-[92%]" preserveAspectRatio="xMidYMax meet" aria-label="Civic" initial={still ? false : { opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-10%' }} transition={{ duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }}>
            <text x="500" y="285" textAnchor="middle" textLength="990" lengthAdjust="spacingAndGlyphs" fontSize="370" fontWeight="600" fill="#fff" fillOpacity="0.93" className="font-geist" style={{ letterSpacing: '-0.04em' }}>CIVIC</text>
          </motion.svg>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 justify-between px-6 md:px-10 py-7 text-sm text-primary/50">
          <p>© 2026 Civic Energy, Chicago. All rights reserved.</p>
          <p>Built for Chicago, built for its people.</p>
        </div>
      </div>
    </footer>
  );
}
