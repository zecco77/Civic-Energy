import React, { useState, useEffect } from 'react';
import { Search, Building2, MapPin, ArrowRight, Loader2, Zap } from '../icons';
import { searchBuilding, BenchmarkingData } from '../services/chicagoData';
import { motion } from 'motion/react';

interface BuildingSearchPageProps {
  onSelect: (building: BenchmarkingData) => void;
}

const LOADING_MESSAGES = [
  "Searching six cities' benchmarking data...",
  "Applying local energy rates...",
  "Comparing to similar buildings...",
  "Building your financial summary..."
];

export function BuildingSearchPage({ onSelect }: BuildingSearchPageProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BenchmarkingData[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);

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
    <div className="min-h-screen flex flex-col bg-bg text-primary relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <img src="./lake-sunset.jpg" alt="" className="absolute inset-0 w-full h-full object-cover object-[50%_75%] animate-[lake-zoom_40s_ease-in-out_infinite_alternate]" />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(246,245,236,0.85) 0%, rgba(246,245,236,0.65) 38%, rgba(246,245,236,0.15) 62%, rgba(246,245,236,0) 100%)' }} />
      </div>

      <div className="flex-1 flex flex-col items-center justify-start px-6 pt-8 md:pt-10 pb-[42vh] mt-16">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl w-full z-10 text-center space-y-8"
        >
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/5 border border-black/5 text-sm font-medium text-primary/70">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary/50 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            Free insights
          </div>
          <h1 className="text-5xl md:text-7xl font-semibold tracking-tight text-primary">
            What is your building losing?
          </h1>
          <p className="text-xl text-primary/60 max-w-2xl mx-auto leading-relaxed">
            Search 54,000 buildings in Chicago, New York, Boston, Seattle, Denver and Washington DC for free insights: the fine under the city's law, how it compares with similar buildings, and what to fix first.
          </p>
        </div>

        <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto w-full">
          <div className="relative flex items-center">
            <MapPin className="absolute left-5 text-primary/40 w-6 h-6" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Building name or address (e.g., 1155 Avenue of the Americas)"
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

        <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-primary/50 mt-6">
          <span>Try:</span>
          <button type="button" onClick={() => handleSuggestionClick('Willis Tower')} className="hover:text-primary transition-colors underline decoration-black/20 underline-offset-4">Willis Tower</button>
          <button type="button" onClick={() => handleSuggestionClick('Chrysler Building')} className="hover:text-primary transition-colors underline decoration-black/20 underline-offset-4">Chrysler Building</button>
          <button type="button" onClick={() => handleSuggestionClick('Space Needle')} className="hover:text-primary transition-colors underline decoration-black/20 underline-offset-4">Space Needle</button>
          <button type="button" onClick={() => handleSuggestionClick('Republic Plaza')} className="hover:text-primary transition-colors underline decoration-black/20 underline-offset-4">Republic Plaza</button>
          <button type="button" onClick={() => handleSuggestionClick('Watergate 600')} className="hover:text-primary transition-colors underline decoration-black/20 underline-offset-4">Watergate 600</button>
        </div>

        {/* Results Dropdown */}
        {hasSearched && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl w-full mx-auto bg-white border border-black/5 rounded-2xl overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.08)] text-left mt-6"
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
                      onClick={() => onSelect(building)}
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
                <p className="text-sm mt-2">Try a different address or ensure the building is over 10,000 sq ft.</p>
              </div>
            )}
          </motion.div>
        )}
      </motion.div>
      </div>
    </div>
  );
}
