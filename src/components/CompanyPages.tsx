import { ArrowRight } from '../icons';
import { BrandPage, PageHero, Section, Grid, Cell, Eyebrow, Btn, ClosingCTA } from './brand';

const POSTS = [
  { cat: 'Insight', t: 'How your building is losing money without you knowing', d: 'Most Chicago buildings pay for energy they never use. Where it goes and how to find it in your own numbers.', href: 'https://medium.com/@zecci77/here-is-a-cleaner-medium-style-version-of-your-article-with-a-more-professional-tone-and-no-792fc8751c26' },
  { cat: 'Company', t: 'Built for Chicago, built for its people', d: 'Why we named it Civic Energy, and who it is for.', href: 'https://medium.com/@zecci77/why-we-named-it-civic-energy-built-for-chicago-built-for-its-people-a21c27b929c9' },
  { cat: 'Guide, coming soon', t: 'Benchmarking is due June 1: what to prepare', d: 'What the City asks for, and how to turn your filing into a plan.', href: '' },
  { cat: 'Guide, coming soon', t: 'How C-PACE pays for upgrades through the tax bill', d: 'Financing larger projects without upfront cash.', href: '' },
  { cat: 'Guide, coming soon', t: 'Stacking ComEd and Peoples Gas rebates', d: 'One plan, two utilities, nothing left on the table.', href: '' },
];

export function BlogPage() {
  return (
    <BrandPage>
      <PageHero art="blog" eyebrow="Library" title={<>Guides for cutting energy waste in Chicago buildings</>} lead="Benchmarking, rebates, financing and practical fixes, written for owners, managers and condo boards." />
      <Section>
        <Grid cols={3}>
          {POSTS.map((p) => (
            <Cell key={p.t} className={`min-h-[240px] flex flex-col ${p.href ? '' : 'opacity-60'}`}>
              <Eyebrow>{p.cat}</Eyebrow>
              <p className="font-geist text-xl mt-4 leading-snug">{p.t}</p>
              <p className="text-sm text-primary/60 mt-3 flex-1">{p.d}</p>
              {p.href && <a href={p.href} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-sm underline">Read on Medium <ArrowRight className="w-3.5 h-3.5" /></a>}
            </Cell>
          ))}
        </Grid>
      </Section>
      <ClosingCTA />
    </BrandPage>
  );
}

export function CareersPage() {
  return (
    <BrandPage>
      <PageHero art="careers" eyebrow="Careers" title={<>No open roles yet. We would still like to hear from you.</>} lead="Civic Energy is a founder-funded Chicago team. When we hire, the first roles will be in building energy engineering, contractor partnerships and product. If that is you, write to us.">
        <Btn href="mailto:zecco@civic-energy.com?subject=Working%20at%20Civic%20Energy">Write to us</Btn>
      </PageHero>
      <ClosingCTA />
    </BrandPage>
  );
}
