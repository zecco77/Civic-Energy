import { ArrowRight, CheckCircle2, ShieldCheck, MapPin, Clock, Zap, Building2, ExternalLink } from '../icons';
import { Marker, Chip, Words, Head, Pill, Glass, IconBox, Photo, RAIL } from './HomeSections';
import { motion } from 'motion/react';
import { useState, useRef } from 'react';
import { CONTRACTOR_DIRECTORY, LICENSE_LOOKUP_URL, quoteRequestText } from '../data/contractors';
import { QuoteRequest } from './QuoteRequest';
import { BrandSelect } from './Select';

const AUTHORIZED_CONTRACTORS = CONTRACTOR_DIRECTORY;

const CATEGORIES = ['HVAC Upgrades', 'Building Envelope', 'Lighting and Controls', 'Energy Auditors'];

export function ContractorsPage() {
  const [showResults, setShowResults] = useState(false);
  const [quote, setQuote] = useState<{ text: string; name?: string; link?: string; title?: string; subject?: string } | null>(null);
  const [activeTab, setActiveTab] = useState(CATEGORIES[0]);
  const resultsRef = useRef<HTMLDivElement>(null);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    businessName: '',
    licenseNumber: '',
    specialties: [] as string[],
    serviceArea: '',
    projectSize: '$10k - $50k'
  });

  const handleSpecialtyChange = (spec: string) => {
    setFormData(prev => ({
      ...prev,
      specialties: prev.specialties.includes(spec)
        ? prev.specialties.filter(s => s !== spec)
        : [...prev.specialties, spec]
    }));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQuote({
      title: 'Apply as a contractor',
      subject: 'Contractor application: ' + (formData.businessName || 'Civic Energy'),
      text: [
        'Contractor application for Civic Energy',
        '',
        'Business name: ' + formData.businessName,
        'License number: ' + formData.licenseNumber,
        'Specialties: ' + (formData.specialties.join(', ') || 'not given'),
        'Service area: ' + formData.serviceArea,
        'Typical project size: ' + formData.projectSize,
        '',
        'I can provide proof of insurance and three references.',
      ].join('\n'),
    });
  };


  const filteredContractors = AUTHORIZED_CONTRACTORS.filter(c => c.category === activeTab);

  const handleFindContractors = () => {
    setShowResults(true);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const STEPS: [string, string][] = [['Your building is pre-filled', 'Address, size, type and the fix from your plan go into the request for you.'], ['Pick up to three contractors', 'Each one works in the trade your fix needs. Check any license in the City lookup.'], ['Compare the quotes', 'Equipment, labor, permits and the rebates each contractor will file, side by side.']];
  const WHY: [any, string, string][] = [[MapPin, 'Matched to your building', 'Only contractors in the trade your fix needs: HVAC, lighting, envelope or an energy audit.'], [ShieldCheck, 'License checked', 'An active state or city license where the work is, and insurance, confirmed before any introduction.'], [Zap, 'Rebates filed for you', 'Every plan lists the local utility rebates, and partners agree to file the paperwork.']];
  const field = 'w-full bg-[#F6F5EC] border border-primary/10 rounded-xl px-4 py-3 text-primary focus:outline-none focus:ring-2 focus:ring-primary/30';

  return (
    <div className="bg-bg text-primary min-h-screen">
      {quote && <QuoteRequest text={quote.text} contractorName={quote.name} contractorLink={quote.link} title={quote.title} subject={quote.subject} onClose={() => setQuote(null)} />}

      {/* Hero: words on the left, the rooftop with a liquid-glass checklist on the right */}
      <section className="border-b border-primary/10">
        <div className={`${RAIL} grid lg:grid-cols-[1.05fr_1fr]`}>
          <div className="px-6 md:px-12 pt-24 md:pt-28 pb-14 lg:border-r border-primary/10">
            <Chip a="Contractors" b="License checked" />
            <Words as="h1" text="The right licensed contractor for every fix." className="font-geist text-[38px] md:text-[56px] tracking-[-0.035em] leading-[1.03] mt-7 max-w-xl" />
            <p className="text-[15px] md:text-base text-primary/60 leading-relaxed mt-6 max-w-md">Each fix in your plan routes to one trade. Before any introduction, Civic checks an active state or city license, insurance and three references, and lists the ComEd and Peoples Gas rebates that apply.</p>
            <div className="flex flex-wrap gap-3 mt-8">
              <button onClick={() => document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' })} className="group inline-flex items-center gap-2.5 rounded-full px-5 py-3 font-geist-mono text-[11px] uppercase tracking-[0.16em] text-white" style={{ background: '#082E29' }}>Find contractors<ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" /></button>
              <button onClick={() => document.getElementById('application-form')?.scrollIntoView({ behavior: 'smooth' })} className="inline-flex items-center rounded-full px-5 py-3 font-geist-mono text-[11px] uppercase tracking-[0.16em] bg-white border border-primary/15 hover:border-primary/40">Join as a contractor</button>
            </div>
          </div>
          <Photo src="./rooftop.jpg" pos="50% 78%" className="min-h-[420px]">
            <div className="h-full grid place-items-center p-6 md:p-10">
              <div className="w-full max-w-[320px] rounded-[28px] p-5 border-[1.5px] border-white/80 backdrop-blur-2xl backdrop-saturate-150" style={{ background: 'linear-gradient(145deg, rgba(255,255,255,0.9), rgba(255,255,255,0.66))', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.95), 0 24px 60px rgba(8,46,41,0.25)' }}>
                <p className="font-geist-mono text-[10.5px] uppercase tracking-[0.16em] text-primary/50">Before any introduction</p>
                <ul className="mt-4 space-y-2.5">
                  {['Active state or city license', 'Insurance on file', 'Three references', 'Rebates listed for each fix'].map((t) => (
                    <li key={t} className="flex items-center gap-2.5 text-sm"><span className="w-5 h-5 rounded-full grid place-items-center shrink-0" style={{ background: '#C9D1BC' }}><CheckCircle2 className="w-3 h-3" /></span>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Photo>
        </div>
      </section>

      {/* How matching works */}
      <section>
        <Marker n={1} label="How matching works" />
        <div className={RAIL}>
          <Head a="One" b="Trade per fix" title="Every fix goes to the trade that does it." lead="No directory to wade through. Your plan already knows which work your building needs." />
          <div className="grid md:grid-cols-3 border-t border-primary/10">
            {WHY.map(([I, t, d], k) => (
              <motion.div key={t} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.08 }} className={`p-6 md:p-8 ${k < 2 ? 'md:border-r border-b md:border-b-0 border-primary/10' : ''}`}>
                <IconBox I={I} size="w-10 h-10" />
                <h3 className="font-geist text-2xl tracking-tight mt-6">{t}</h3>
                <p className="text-[15px] text-primary/60 mt-3 leading-relaxed">{d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Directory */}
      <section id="directory" className="scroll-mt-16">
        <Marker n={2} label="Directory" />
        <div className={RAIL}>
          <Head a="Listed" b="Chicago contractors" title="Contractors by trade." lead="Chicago listings for now, with New York, Boston, Seattle, Denver and DC being recruited. None is a verified Civic partner yet, so check the license before you hire." />
          <div className="flex flex-wrap justify-center gap-2 px-6 pb-8">
            {CATEGORIES.map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)} className={`rounded-full px-4 py-2 text-sm transition-colors ${activeTab === tab ? 'text-white' : 'bg-white border border-primary/15 hover:border-primary/35'}`} style={activeTab === tab ? { background: '#082E29' } : undefined}>{tab}</button>
            ))}
          </div>
          <div className="grid md:grid-cols-3 border-t border-primary/10">
            {filteredContractors.map((c, k) => (
              <motion.div key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.06 }} className={`p-6 md:p-8 flex flex-col ${k % 3 !== 2 ? 'md:border-r' : ''} border-b md:border-b-0 border-primary/10`}>
                <p className="font-geist-mono text-[10.5px] uppercase tracking-[0.16em] text-primary/45">{c.category}</p>
                <h3 className="font-geist text-xl tracking-tight mt-3">{c.name}</h3>
                <p className="flex items-start gap-2 text-sm text-primary/60 mt-3"><Building2 className="w-4 h-4 mt-0.5 shrink-0" />{c.typicalProject}</p>
                <a href={LICENSE_LOOKUP_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary/60 mt-2 hover:text-primary"><ShieldCheck className="w-4 h-4 shrink-0" /><span className="underline underline-offset-2">Check license with the City</span></a>
                <p className="flex items-center gap-2 text-xs text-primary/45 mt-2"><Clock className="w-3.5 h-3.5 shrink-0" />Listed, not yet a verified partner</p>
                <div className="flex gap-2 mt-6 pt-2 mt-auto">
                  <button onClick={() => setQuote({ text: quoteRequestText({ building: 'My building', action: c.category, contractor: c.name }), name: c.name, link: c.link })} className="flex-1 inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm text-white" style={{ background: '#082E29' }}>Request quote<ArrowRight className="w-3.5 h-3.5" /></button>
                  <a href={c.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm bg-white border border-primary/15 hover:border-primary/35">Website<ExternalLink className="w-3.5 h-3.5" /></a>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Getting quotes */}
      <section>
        <Marker n={3} label="Get quotes" />
        <div className={RAIL}>
          <Head a="Three" b="Steps to a quote" title="Comparable quotes, without the phone calls.">
            <div className="mt-8"><Pill to="/search">Find my building</Pill></div>
          </Head>
          <Photo src="./river.jpg" pos="50% 62%" className="border-t border-primary/10">
            <div className="relative grid md:grid-cols-3 gap-4 md:gap-5 p-5 md:p-10">
              {STEPS.map(([t, d], k) => (
                <Glass key={t} className="p-6">
                  <p className="font-geist text-4xl tracking-tight">{String(k + 1).padStart(2, '0')}</p>
                  <p className="font-geist text-lg mt-4">{t}</p>
                  <p className="text-sm text-primary/60 mt-2 leading-relaxed">{d}</p>
                </Glass>
              ))}
            </div>
          </Photo>
        </div>
      </section>

      {/* For contractors */}
      <section id="application-form" className="scroll-mt-16">
        <Marker n={4} label="For contractors" />
        <div className={RAIL}>
          <div className="grid lg:grid-cols-[1fr_1.1fr] border-b border-primary/10">
            <div className="lg:border-r border-primary/10">
              <Head a="Join" b="The network" title="Grow your contracting business." lead="Owners come to you with their building already analyzed and a fix already chosen." center={false}>
                <ul className="mt-7 space-y-3">
                  {['Leads arrive with the full building context.', 'No cold outreach. Owners request quotes directly.', 'A referral fee only on completed jobs. Nothing for introductions.'].map((t) => (
                    <li key={t} className="flex gap-3 text-[15px]"><CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" style={{ color: '#FF7500' }} /><span className="text-primary/75">{t}</span></li>
                  ))}
                </ul>
              </Head>
            </div>
            <div className="p-6 md:p-10">
              <div className="relative rounded-2xl bg-white ring-1 ring-primary/10 p-6 md:p-8">
                {isSubmitted && (
                  <div className="absolute inset-0 bg-white z-10 rounded-2xl flex flex-col items-center justify-center p-8 text-center">
                    <CheckCircle2 className="w-10 h-10 mb-4" style={{ color: '#4F8A5B' }} />
                    <h3 className="font-geist text-2xl">Thank you</h3>
                    <p className="text-primary/60 mt-2">We review applications within 2 business days.</p>
                  </div>
                )}
                <p className="font-geist-mono text-[10.5px] uppercase tracking-[0.16em] text-primary/50">[ Application ]</p>
                <h3 className="font-geist text-2xl tracking-tight mt-3 mb-6">Apply as a contractor</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div><label className="block text-sm text-primary/70 mb-1">Business name</label><input type="text" name="businessName" value={formData.businessName} onChange={handleInputChange} required className={field} placeholder="e.g. Acme HVAC" /></div>
                  <div><label className="block text-sm text-primary/70 mb-1">License number (state or city)</label><input type="text" name="licenseNumber" value={formData.licenseNumber} onChange={handleInputChange} required className={field} placeholder="e.g. 055-123456" /></div>
                  <div>
                    <label className="block text-sm text-primary/70 mb-2">Specialties</label>
                    <div className="flex flex-wrap gap-2">
                      {['HVAC', 'Lighting', 'Envelope', 'Controls'].map((spec) => {
                        const on = formData.specialties.includes(spec);
                        return <button type="button" key={spec} onClick={() => handleSpecialtyChange(spec)} className={`rounded-full px-4 py-2 text-sm transition-colors ${on ? 'text-white' : 'bg-[#F6F5EC] border border-primary/10'}`} style={on ? { background: '#082E29' } : undefined}>{spec}</button>;
                      })}
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div><label className="block text-sm text-primary/70 mb-1">Service area (ZIPs)</label><input type="text" name="serviceArea" value={formData.serviceArea} onChange={handleInputChange} required className={field} placeholder="e.g. 60601, 60602" /></div>
                    <div><label className="block text-sm text-primary/70 mb-1">Typical project size</label>
                      <BrandSelect name="projectSize" value={formData.projectSize} onChange={handleInputChange} className={field}>
                        <option value="$10k - $50k">$10k - $50k</option><option value="$50k - $100k">$50k - $100k</option><option value="$100k+">$100k+</option>
                      </BrandSelect>
                    </div>
                  </div>
                  <button type="submit" disabled={isSubmitting} className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-white font-medium disabled:opacity-70" style={{ background: '#082E29' }}>Apply now<ArrowRight className="w-4 h-4" /></button>
                  <p className="text-xs text-primary/45 text-center">Reviewed within 2 business days.</p>
                </form>
              </div>
            </div>
          </div>
        </div>
        <div className={`${RAIL} h-16 md:h-24`} />
      </section>
    </div>
  );
}
