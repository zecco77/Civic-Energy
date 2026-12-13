import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { EngravedHero } from './EngravedHero';
import { motion } from 'motion/react';
import { ArrowRight, Building2, LineChart, Zap, Leaf, ShieldCheck, ArrowUpRight, Search, MapPin, Loader2 } from '../icons';
import { searchBuilding, BenchmarkingData } from '../services/chicagoData';

const FEATURES = [
  {
    title: "Neighbourhood Insights",
    description: "Compare your building's performance against similar properties in your area to identify realistic improvement targets."
  },
  {
    title: "Interactive Map",
    description: "Visualize energy consumption and emissions data across Chicago's commercial real estate landscape."
  },
  {
    title: "Loss Discovery",
    description: "Pinpoint exact areas of energy waste in your building systems using our advanced analytics engine."
  },
  {
    title: "Saving Tracking",
    description: "Monitor the ROI of your retrofit projects in real-time and track your progress towards decarbonisation goals."
  },
  {
    title: "Upload Bills & Utilities",
    description: "Seamlessly integrate your utility data by uploading bills directly to our platform for automated processing."
  }
];

const LOADING_MESSAGES = [
  "Pulling Chicago benchmarking data...",
  "Calculating ComEd rates...",
  "Comparing to similar buildings...",
  "Building your financial summary..."
];

interface LandingPageProps {
  onSelect?: (building: BenchmarkingData) => void;
}

export function LandingPage({ onSelect }: LandingPageProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BenchmarkingData[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % FEATURES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      interval = setInterval(() => {
        setLoadingMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
      }, 1500);
    } else {
      setLoadingMessageIndex(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.length < 3) return;
    
    setLoading(true);
    setHasSearched(true);
    const data = await searchBuilding(query);
    setResults(data);
    setLoading(false);
  };

  const handleSuggestionClick = async (suggestion: string) => {
    setQuery(suggestion);
    setLoading(true);
    setHasSearched(true);
    const data = await searchBuilding(suggestion);
    setResults(data);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-bg text-primary">
      {/* Hero Section */}
      <section className="relative min-h-[680px] md:h-[calc(100vh-4rem)] overflow-hidden bg-bg border-b border-primary/15">
        <EngravedHero className="absolute inset-0 w-full h-full" />
        <div className="relative z-10 w-full max-w-7xl mx-auto px-6 pt-8 md:pt-14 pb-[34vh] md:pb-10">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-xl w-full z-10 text-left space-y-6 bg-bg/85 md:bg-transparent rounded-3xl p-4 md:p-0 -m-4 md:m-0"
          >
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-bg border border-primary/20 text-sm font-medium text-primary/80">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary/50 opacity-20"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                </span>
                Chicago building energy, from public data
              </div>
              <h1 className="text-4xl md:text-[3.4rem] leading-[1.05] font-semibold tracking-tight text-primary text-balance">
                Every Chicago building leaks money. We find it, fix it, and prove it.
              </h1>
              <p className="text-lg text-primary/75 leading-relaxed">
                See what your building is losing, get a plan with every ComEd and Peoples Gas rebate stacked, and a vetted local contractor for each fix. You pay only from verified savings.
              </p>
            </div>

            <form onSubmit={handleSearch} className="relative w-full">
              <div className="relative flex items-center">
                <MapPin className="absolute left-5 text-primary/40 w-6 h-6" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter a Chicago building address (e.g., Franklin Center)"
                  className="w-full pl-14 pr-36 py-5 bg-white border border-black/5 rounded-2xl text-lg text-primary placeholder-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary/50 transition-all shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
                />
                <button
                  type="submit"
                  disabled={loading || query.length < 3}
                  className={`absolute right-2 top-2 bottom-2 px-8 bg-accent hover:bg-accent-dark disabled:bg-black/5 disabled:text-primary/40 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2 ${loading ? 'bg-primary/10 text-primary' : ''}`}
                >
                  {loading ? (
                    <>
                      <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary/50 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                      </span>
                      Analyzing
                    </>
                  ) : 'Analyze'}
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center justify-start gap-3 text-sm text-primary/60 mt-4">
              <span>Try:</span>
              <button type="button" onClick={() => handleSuggestionClick('Franklin Center')} className="hover:text-primary transition-colors underline decoration-black/20 underline-offset-4">Franklin Center</button>
              <button type="button" onClick={() => handleSuggestionClick('111 S Wacker')} className="hover:text-primary transition-colors underline decoration-black/20 underline-offset-4">111 S Wacker</button>
              <button type="button" onClick={() => handleSuggestionClick('Willis Tower')} className="hover:text-primary transition-colors underline decoration-black/20 underline-offset-4">Willis Tower</button>
            </div>

            <div className="flex flex-wrap items-center justify-start gap-2 mt-4">
              {['Free to start', 'Every rebate stacked', 'No savings, no fee'].map((c) => (
                <span key={c} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-black/5 text-sm font-medium text-primary">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                  {c}
                </span>
              ))}
            </div>
            <p className="text-sm text-primary/60 mt-4">
              Small business or home? <Link to="/small-business" className="font-medium text-primary underline">Estimate from your bills</Link>
            </p>
            <p className="hidden md:block text-xs text-primary/50 mt-2">Move your cursor to change the wind. Click the sky to send fixes to a building.</p>

            {/* Results Dropdown */}
            {hasSearched && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full bg-white border border-black/5 rounded-2xl overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.08)] text-left mt-6"
              >
                {loading ? (
                  <div className="p-12 text-center text-primary/60 flex flex-col items-center gap-4">
                    <Loader2 className="w-10 h-10 animate-spin text-primary" />
                    <p className="text-lg font-medium animate-pulse">{LOADING_MESSAGES[loadingMessageIndex]}</p>
                  </div>
                ) : results.length > 0 ? (
                  <ul className="divide-y divide-black/5">
                    {results.map((building, idx) => (
                      <li key={building.row_id || building.id || idx}>
                        <button
                          onClick={() => onSelect && onSelect(building)}
                          className="w-full p-4 hover:bg-black/5 transition-colors flex items-center justify-between group text-left"
                        >
                          <div className="flex items-start gap-4">
                            <div className="p-2.5 bg-black/5 rounded-xl group-hover:bg-primary/10 group-hover:text-primary transition-colors text-primary/60">
                              <Building2 className="w-6 h-6" />
                            </div>
                            <div>
                              <h3 className="text-lg font-medium text-primary group-hover:text-primary transition-colors tracking-tight">
                                {building.property_name || building.address}
                              </h3>
                              <p className="text-sm text-primary/60 mt-0.5">
                                {building.address} • {building.primary_property_type} • {building.gross_floor_area_buildings_sq_ft} sq ft
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="w-5 h-5 text-primary/30 group-hover:text-primary transform group-hover:translate-x-1 transition-all" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="p-8 text-center text-primary/60">
                    <p>No buildings found matching "{query}".</p>
                    <p className="text-sm mt-2">The city only tracks buildings over 50,000 sq ft. <Link to="/small-business" className="underline text-primary">Estimate from your bills instead</Link>.</p>
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>
        </div>
      </section>

      {/* The gap */}
      <section className="py-16 px-6 max-w-7xl mx-auto">
        <div className="max-w-3xl mb-12">
          <h2 className="text-4xl md:text-5xl font-semibold tracking-tight">Chicago measures building energy. Almost nobody fixes it.</h2>
          <p className="text-lg text-primary/70 mt-4">
            Large buildings must report their energy use to the City every year, but nothing requires them to act on it. Civic turns that report into a fix.
          </p>
        </div>
        <div className="grid sm:grid-cols-3 gap-6">
          {[
            { n: 'Under 1%', t: "of Chicago's buildings must benchmark, yet they use about 20% of all building energy.", src: 'https://catalog-beta.data.gov/dataset/chicago-energy-benchmarking', srcName: 'City of Chicago via data.gov' },
            { n: 'About 68%', t: "of Chicago's emissions come from buildings.", src: 'https://www.utilitydive.com/news/chicago-mayor-natural-gas-ban-new-buildings-electrification-decarbonization-emissions/705736/', srcName: 'Utility Dive' },
            { n: '3,852', t: 'Chicago buildings in our data, with 28,329 yearly energy reports from 2014 to 2023.', src: 'https://data.cityofchicago.org/Environment-Sustainable-Development/Chicago-Energy-Benchmarking/xq83-jr8c', srcName: 'Chicago Data Portal' },
          ].map((s) => (
            <div key={s.n} className="bg-white rounded-3xl p-8 border border-black/5">
              <p className="text-5xl font-semibold tracking-tight text-accent">{s.n}</p>
              <p className="text-lg text-primary mt-3">{s.t}</p>
              <a href={s.src} target="_blank" rel="noopener noreferrer" className="text-xs text-primary/50 underline mt-4 inline-block">Source: {s.srcName}</a>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 px-6">
        <div className="max-w-7xl mx-auto bg-primary rounded-[2.5rem] p-8 md:p-16 text-white">
          <h2 className="text-4xl md:text-5xl font-semibold tracking-tight max-w-3xl">From "what am I wasting?" to "fixed and verified".</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
            {[
              { k: '1', h: 'Diagnose, free', t: "Your building's yearly loss from the city's own data, compared with similar buildings nearby." },
              { k: '2', h: 'Plan with every rebate', t: 'Fixes ranked by payback, each with its ComEd, Peoples Gas or C-PACE support.' },
              { k: '3', h: 'Matched local contractor', t: 'Each fix goes to a contractor in that trade, with license and insurance checked first.' },
              { k: '4', h: 'Paid from verified savings', t: 'We measure 12 months of bills against a weather-adjusted baseline. No savings, no fee.' },
            ].map((st) => (
              <div key={st.k} className="bg-white/5 border border-white/10 rounded-3xl p-6">
                <span className="w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center font-semibold">{st.k}</span>
                <h3 className="text-xl font-semibold mt-5">{st.h}</h3>
                <p className="text-white/75 mt-2">{st.t}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 mt-10">
            <Link to="/search" className="bg-accent hover:bg-accent-dark text-white px-6 py-3 rounded-full font-medium min-h-[44px] inline-flex items-center gap-2">Find my building <ArrowRight className="w-4 h-4" /></Link>
            <Link to="/agreement" className="bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-full font-medium min-h-[44px] inline-flex items-center">See the savings agreement</Link>
          </div>
        </div>
      </section>

      {/* Why Civic vs alternatives */}
      <section className="py-16 px-6 max-w-7xl mx-auto">
        <div className="max-w-3xl mb-10">
          <h2 className="text-4xl md:text-5xl font-semibold tracking-tight">Others stop at one step. Civic follows through.</h2>
          <p className="text-lg text-primary/70 mt-4">
            Utility programs diagnose, software reports, contractors sell their own trade. Civic connects the steps and is paid only on results. We send you to the free programs first.
          </p>
        </div>
        <div className="overflow-x-auto bg-white rounded-3xl border border-black/5">
          <table className="w-full text-left min-w-[720px]">
            <thead>
              <tr className="border-b border-black/5 text-sm text-primary/60">
                <th className="p-4 font-medium">What you get</th>
                <th className="p-4 font-medium">Utility programs</th>
                <th className="p-4 font-medium">Dashboards and benchmarking tools</th>
                <th className="p-4 font-medium">National efficiency providers</th>
                <th className="p-4 font-semibold text-primary bg-accent/10">Civic Energy</th>
              </tr>
            </thead>
            <tbody className="text-primary">
              {[
                ['Free first look at your building', 'Yes', 'Partly', 'Yes', 'Yes'],
                ['ComEd and Peoples Gas rebates in one plan', 'Each utility separately', 'No', 'Partly', 'Yes'],
                ['A matched contractor for every fix', 'Partly', 'No', 'Their own crews', 'Yes, local and license-checked'],
                ['Follow-through after the assessment', 'No', 'No', 'Yes', 'Yes'],
                ['Paid only from verified savings', 'Not applicable (free)', 'No', 'Often', 'Yes'],
                ['You keep the equipment', 'Yes', 'Yes', 'Varies', 'Yes'],
              ].map((row) => (
                <tr key={row[0]} className="border-b border-black/5 last:border-0">
                  <td className="p-4 font-medium">{row[0]}</td>
                  <td className="p-4 text-primary/70">{row[1]}</td>
                  <td className="p-4 text-primary/70">{row[2]}</td>
                  <td className="p-4 text-primary/70">{row[3]}</td>
                  <td className="p-4 font-semibold bg-accent/10">{row[4]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-primary/50 mt-3">General comparison of approaches, not of any single company. Program details change; check each provider.</p>
      </section>

      {/* Who we serve */}
      <section className="py-16 px-6 max-w-7xl mx-auto">
        <h2 className="text-4xl md:text-5xl font-semibold tracking-tight mb-10">A path for every Chicago building.</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { h: 'Large buildings', sub: 'Offices, hotels, large multifamily', t: 'Shared savings: 20 to 30% of verified savings for 36 months, with a yearly cap.', cta: 'Find my building', to: '/search' },
            { h: 'Mid-size buildings', sub: 'Owners who manage their own projects', t: 'A one-time report and action plan with rebates and contractor matches.', cta: 'See pricing', to: '/pricing' },
            { h: 'Small business and home', sub: 'Shops, restaurants, homes, two-flats', t: 'A free estimate from your bills, the free programs to claim first, and a maintenance plan.', cta: 'Estimate from bills', to: '/small-business' },
            { h: 'Contractors', sub: 'HVAC, lighting, envelope, controls', t: 'Introductions to owners who already know what they need and which rebates apply.', cta: 'Join the network', to: '/contractors' },
          ].map((c) => (
            <div key={c.h} className="bg-white rounded-3xl p-8 border border-black/5 flex flex-col">
              <h3 className="text-2xl font-semibold text-primary">{c.h}</h3>
              <p className="text-sm text-primary/60 mt-1">{c.sub}</p>
              <p className="text-primary mt-5 flex-1">{c.t}</p>
              <Link to={c.to} className="mt-6 inline-flex items-center gap-2 font-medium text-accent hover:underline">{c.cta} <ArrowRight className="w-4 h-4" /></Link>
            </div>
          ))}
        </div>
      </section>

      {/* Free programs */}
      <section className="py-16 px-6 max-w-7xl mx-auto">
        <div className="bg-white rounded-3xl border border-black/5 p-8 md:p-12">
          <h2 className="text-3xl font-semibold tracking-tight">Free programs we help you claim first</h2>
          <p className="text-primary/70 mt-3 max-w-2xl">Before you spend a dollar, we point you to the free help available in Chicago. Civic covers the steps they don't. These are public programs, not Civic partners.</p>
          <div className="flex flex-wrap gap-3 mt-6">
            {[
              ['ComEd Energy Efficiency Program', 'https://comed.com/ways-to-save/for-your-business'],
              ['Peoples Gas Energy Efficiency', 'https://www.peoplesgasdelivery.com/savings/business/rebates'],
              ['Chicago PACE', 'https://www.chicago.gov/city/en/depts/dcd/provdrs/ec_dev/svcs/chicago-pace.html'],
              ['Cook County C-PACE', 'https://cookcountyil.gov/service/clean-energy-cpace-program'],
              ['Elevate', 'https://www.elevatenp.org'],
              ['Chicago Bungalow Association', 'https://www.chicagobungalow.org/apply'],
            ].map(([n, u]) => (
              <a key={n} href={u} target="_blank" rel="noopener noreferrer" className="px-4 py-2.5 rounded-full border border-black/10 bg-bg text-primary font-medium hover:border-black/30 min-h-[44px] inline-flex items-center">{n}</a>
            ))}
          </div>
        </div>
      </section>

      {/* News */}
      <section className="py-16 bg-primary text-white border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-3 gap-12">
          <div>
            <h2 className="text-4xl font-light tracking-tight mb-6">Latest news &<br />insights</h2>
            <p className="text-white/70 mb-8">
              Explore activities and the ways in which we actively participate in reducing carbon emissions.
            </p>
            <Link to="/blog" className="inline-flex items-center gap-2 bg-accent hover:bg-accent-dark text-white px-6 py-3 rounded-full font-medium transition-colors text-sm">
              View all news
              <div className="w-2 h-2 rounded-full bg-white" />
            </Link>
          </div>
          
          <div className="bg-white text-primary rounded-[2rem] overflow-hidden flex flex-col">
            <div className="p-8 flex-1">
              <h3 className="text-xl font-medium mb-4">How Your Building Is Losing Money Without You Knowing</h3>
              <a href="https://medium.com/@zecci77/here-is-a-cleaner-medium-style-version-of-your-article-with-a-more-professional-tone-and-no-792fc8751c26" target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:text-accent transition-colors underline decoration-black/20 underline-offset-4">View post</a>
            </div>
            <div className="h-48 bg-black/5">
              <img src="https://images.unsplash.com/photo-1524168272322-bf73616d9cb5?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D" alt="News" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
          </div>

          <div className="bg-white text-primary rounded-[2rem] overflow-hidden flex flex-col">
            <div className="p-8 flex-1">
              <h3 className="text-xl font-medium mb-4">Built for Chicago, Built for Its People</h3>
              <a href="https://medium.com/@zecci77/why-we-named-it-civic-energy-built-for-chicago-built-for-its-people-a21c27b929c9" target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:text-accent transition-colors underline decoration-black/20 underline-offset-4">View post</a>
            </div>
            <div className="h-48 bg-black/5">
              <img src="https://images.unsplash.com/photo-1643151663724-ab51858d5fe1?q=80&w=1374&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D" alt="News" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20 px-6 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-2 gap-16 items-center">
          <div className="relative w-full aspect-square max-w-[550px] mx-auto">
            <div className="absolute inset-8 bg-accent/20 rounded-[3rem] -z-10 translate-x-4 translate-y-4" />
            <div className="absolute left-0 top-0 w-[65%] h-[65%] z-10 flex items-center justify-center">
              <img src="https://images.pexels.com/photos/36905256/pexels-photo-36905256.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2" alt="Engineers" className="w-full h-full object-contain rounded-[2rem] md:rounded-[3rem]" referrerPolicy="no-referrer" />
            </div>
            <div className="absolute right-0 bottom-0 w-[65%] h-[65%] z-20 flex items-center justify-center">
              <img src="https://images.pexels.com/photos/36905263/pexels-photo-36905263.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2" alt="City" className="w-full h-full object-contain rounded-[2rem] md:rounded-[3rem]" referrerPolicy="no-referrer" />
            </div>
          </div>
          
          <div className="space-y-8">
            <h2 className="text-4xl md:text-5xl font-light tracking-tight">Why we're doing this?</h2>
            <p className="text-lg leading-relaxed">
              Civic Energy was started in Chicago, for Chicago. The data to cut energy waste is already public, and the rebates and contractors already exist. What's missing is someone who connects them and is paid only when it works. That's us.
            </p>
            <Link to="/about" className="inline-flex items-center gap-2 bg-accent hover:bg-accent-dark text-white px-6 py-3 rounded-full font-medium transition-colors">
              Find out more
              <div className="w-2 h-2 rounded-full bg-white" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="py-16 bg-primary text-white mt-8">
        <div className="max-w-4xl mx-auto px-6 text-center flex flex-col items-center">
          <h2 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight mb-4">See your building's number in seconds.</h2>
          <p className="text-lg text-white/70 mb-10 max-w-2xl">Free to start. Every rebate stacked. No savings, no fee.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/search" className="inline-flex items-center gap-2 bg-accent hover:bg-accent-dark text-white px-8 py-4 rounded-full font-medium min-h-[44px]">Find my building <ArrowRight className="w-4 h-4" /></Link>
            <Link to="/small-business" className="inline-flex items-center gap-2 bg-white text-primary px-8 py-4 rounded-full font-medium hover:bg-gray-100 min-h-[44px]">Small business or home</Link>
            <Link to="/contact" className="inline-flex items-center gap-2 bg-white/10 text-white px-8 py-4 rounded-full font-medium hover:bg-white/20 min-h-[44px]">Talk to us</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
