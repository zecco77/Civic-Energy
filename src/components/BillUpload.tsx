import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, FileText, CheckCircle2, AlertCircle, Loader2, TrendingUp, DollarSign, Zap, Calendar, Building2, ArrowRight, BarChart3, Database, Pencil, Trash2, X, Check, Filter } from '../icons';
import { motion } from 'motion/react';
import { formatCurrency } from '../services/financials';
import { MetricTooltip } from './Dashboard';
import { readBill } from '../lib/billReader';
import { BrandSelect } from './Select';

interface BillData {
  totalCost: number;
  usageKwh: number;
  billingPeriod: string;
  provider: string;
  unit?: 'kWh' | 'therms';
}

interface BillUploadProps {
  currentFinancials: any;
  onRefinedData: (data: any) => void;
  buildingId: string;
}

export function BillUpload({ currentFinancials, onRefinedData, buildingId }: BillUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'completed' | 'error'>('idle');
  const [extractedData, setExtractedData] = useState<BillData | null>(null);
  const [historicalBills, setHistoricalBills] = useState<BillData[]>(() => {
    const saved = localStorage.getItem(`bills_${buildingId}`);
    return saved ? JSON.parse(saved) : [];
  });
  const historicalBillsRef = useRef<BillData[]>([]);

  // Keep ref in sync
  useEffect(() => {
    historicalBillsRef.current = historicalBills;
    localStorage.setItem(`bills_${buildingId}`, JSON.stringify(historicalBills));
  }, [historicalBills, buildingId]);
  const [errorMsg, setErrorMsg] = useState('');
  const [refinedFinancials, setRefinedFinancials] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<BillData | null>(null);
  
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');

  function getBillDate(period: string): Date {
    const parts = period.toLowerCase().split(/to|through|-/);
    const dateStr = parts.length > 1 ? parts[1].trim() : parts[0].trim();
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? new Date() : d;
  }

  const availableYears = React.useMemo(() => {
    const years = new Set<string>();
    historicalBills.forEach(bill => {
      const d = getBillDate(bill.billingPeriod);
      if (!isNaN(d.getTime())) {
        years.add(d.getFullYear().toString());
      }
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [historicalBills]);

  const filteredBills = React.useMemo(() => {
    return historicalBills.filter(bill => {
      if (selectedYear === 'all') return true;
      
      const d = getBillDate(bill.billingPeriod);
      if (isNaN(d.getTime())) return true;

      const yearStr = d.getFullYear().toString();
      const monthStr = d.getMonth().toString();

      if (selectedYear !== 'all' && yearStr !== selectedYear) return false;
      if (selectedYear !== 'all' && selectedMonth !== 'all' && monthStr !== selectedMonth) return false;
      
      return true;
    });
  }, [historicalBills, selectedYear, selectedMonth]);

  const [manualInputMode, setManualInputMode] = useState(false);
  const [manualCost, setManualCost] = useState('');
  const [manualUsage, setManualUsage] = useState('');
  const [manualProvider, setManualProvider] = useState('');
  const [manualHvacType, setManualHvacType] = useState('');
  const [manualOccupancy, setManualOccupancy] = useState('');

  const [manualBillingPeriod, setManualBillingPeriod] = useState('');

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCost || !manualUsage) return;
    
    // Format the YYYY-MM input to "Month Year" if available
    let formattedPeriod = "Manual Entry";
    if (manualBillingPeriod) {
      const [year, month] = manualBillingPeriod.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1);
      formattedPeriod = date.toLocaleString('default', { month: 'long', year: 'numeric' });
    }

    const data: BillData = {
      totalCost: parseFloat(manualCost),
      usageKwh: parseFloat(manualUsage),
      billingPeriod: formattedPeriod,
      provider: manualProvider || "Unknown"
    };
    
    handleExtractedData(data);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    for (const f of Array.from(e.dataTransfer.files || [])) await processFile(f);
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    const files = Array.from(e.target.files || []);
    for (const f of files) await processFile(f);
    e.target.value = '';
  };

  const [readNote, setReadNote] = useState('');
  const processFile = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) { setErrorMsg('That file is over 10 MB. Upload a smaller PDF or photo.'); setStatus('error'); return; }
    setStatus('processing');
    setErrorMsg(''); setReadNote('');
    setRefinedFinancials(null);
    const res = await readBill(file);
    if (!res.ok) {
      setErrorMsg((res as any).message);
      setManualInputMode(true);
      setStatus('error');
      return;
    }
    const label = (ym: string) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1).toLocaleString('en-US', { month: 'long', year: 'numeric' }); };
    const read: BillData[] = (res as any).bills.map((x) => ({ totalCost: x.totalCost, usageKwh: x.usage, unit: x.unit, billingPeriod: label(x.billingPeriod), provider: x.provider }));
    // newest first, and skip a period and service that is already in the list
    const have = new Set(historicalBillsRef.current.map((h) => `${h.billingPeriod}|${h.unit || 'kWh'}|${h.provider}`));
    const fresh = read.filter((x) => !have.has(`${x.billingPeriod}|${x.unit}|${x.provider}`));
    const sorted = [...fresh].sort((p, q) => new Date(q.billingPeriod).getTime() - new Date(p.billingPeriod).getTime());
    if (!sorted.length) { setReadNote('These bills are already in your list.'); setStatus('completed'); return; }
    setReadNote(`Read ${sorted.length} ${sorted.length === 1 ? 'bill' : 'bills'} from ${file.name}.${(res as any).note ? ` ${(res as any).note}` : ''}`);
    const updated = [...sorted, ...historicalBillsRef.current];
    setExtractedData(sorted[0]);
    setHistoricalBills(updated);
    setStatus('completed');
    recalculateFinancials(updated);
  };

  const recalculateFinancials = (bills: BillData[], baseBillingPeriod?: string) => {
    if (bills.length === 0) {
      setRefinedFinancials(null);
      onRefinedData(null);
      return;
    }

    // Group costs by billing period to handle multiple bills per month
    const costByMonth: Record<string, number> = {};
    bills.forEach(bill => {
      costByMonth[bill.billingPeriod] = (costByMonth[bill.billingPeriod] || 0) + bill.totalCost;
    });

    // Use up to the latest 12 months on file. A full year is exact; fewer months are averaged and scaled.
    const months = Object.keys(costByMonth).sort((p, q) => new Date(q).getTime() - new Date(p).getTime()).slice(0, 12);
    const annualizedCost = months.length >= 12 ? months.reduce((t, m) => t + costByMonth[m], 0) : (months.reduce((t, m) => t + costByMonth[m], 0) / Math.max(1, months.length)) * 12;
    const scaleFactor = currentFinancials.totalAnnualCost > 0 ? annualizedCost / currentFinancials.totalAnnualCost : 1;

    const savingsPercentage = currentFinancials.savingsPotentialPercentage / 100;
    const newSavingsPotential = annualizedCost * savingsPercentage;
    const newIncreasedNOI = newSavingsPotential;
    const newIncreasedBuildingValue = newIncreasedNOI / currentFinancials.capRate;

    const refined = {
      ...currentFinancials,
      totalAnnualCost: annualizedCost,
      savingsPotential: newSavingsPotential,
      increasedNOI: newIncreasedNOI,
      increasedBuildingValue: newIncreasedBuildingValue,
      monthlyLoss: newSavingsPotential / 12,
      dailyLoss: newSavingsPotential / 365,
      estimatedWastedEnergy: newSavingsPotential / 0.8, // Reverse of the * 0.8 rule
      diagnostics: {
        hvac: currentFinancials.diagnostics.hvac * scaleFactor,
        envelope: currentFinancials.diagnostics.envelope * scaleFactor,
        lighting: currentFinancials.diagnostics.lighting * scaleFactor,
        peakDemand: currentFinancials.diagnostics.peakDemand * scaleFactor,
        plugLoad: currentFinancials.diagnostics.plugLoad * scaleFactor,
      },
      isRefined: true,
      confidenceScore: months.length >= 12 ? 'High' : 'Medium', monthsOnFile: months.length
    };

    setRefinedFinancials(refined);
    onRefinedData(refined);
  };

  const handleExtractedData = (data: BillData) => {
    setExtractedData(data);
    const updatedBills = [data, ...historicalBillsRef.current];
    setHistoricalBills(updatedBills);
    setStatus('completed');

    recalculateFinancials(updatedBills, data.billingPeriod);
  };

  const handleEdit = (idx: number, bill: BillData) => {
    setEditingIdx(idx);
    setEditForm({ ...bill });
  };

  const handleSaveEdit = (idx: number) => {
    if (!editForm) return;
    const updatedBills = [...historicalBills];
    updatedBills[idx] = editForm;
    setHistoricalBills(updatedBills);
    setEditingIdx(null);
    setEditForm(null);
    recalculateFinancials(updatedBills);
  };

  const handleCancelEdit = () => {
    setEditingIdx(null);
    setEditForm(null);
  };

  const handleDelete = (idx: number) => {
    const updatedBills = historicalBills.filter((_, i) => i !== idx);
    setHistoricalBills(updatedBills);
    recalculateFinancials(updatedBills);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-black/[0.06]">
        <div className="max-w-3xl mb-6">
          <p className="font-geist-mono text-[10px] uppercase tracking-[0.2em] text-primary/50 mb-2">Your bills</p>
          <h3 className="font-geist text-xl text-primary tracking-tight mb-1.5">Upload 12 months of bills to set the baseline</h3>
          <p className="text-primary/60">
            Each bill replaces an estimate with a real number: your actual rates, your actual use, and the baseline every future month is measured against. Prefer typing? Enter the totals by hand.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upload Section */}
          <div>
            <div 
              className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all ${
                dragActive ? 'border-accent bg-accent/5' : 'border-black/10 hover:border-primary/30 hover:bg-black/5'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input 
                ref={fileInputRef}
                type="file" 
                className="hidden" 
                accept=".pdf,image/*,.csv,.txt,.xml"
                multiple
                onChange={handleChange}
              />
              
              {status === 'idle' || status === 'error' ? (
                <div className="flex flex-col items-center cursor-pointer">
                  <div className="w-16 h-16 bg-primary/5 rounded-full flex items-center justify-center mb-4">
                    <UploadCloud className="w-8 h-8 text-primary/60" />
                  </div>
                  <p className="text-primary font-medium mb-1">Click to upload or drag and drop</p>
                  <p className="text-sm text-primary/50">PDF, photo or CSV export · several at once is fine</p>
                  {status === 'error' && (
                    <p className="text-sm text-[#B76E00] mt-4 flex items-center gap-1.5 justify-center">
                      <AlertCircle className="w-4 h-4" /> {errorMsg}
                    </p>
                  )}
                </div>
              ) : status === 'uploading' ? (
                <div className="flex flex-col items-center py-4">
                  <Loader2 className="w-10 h-10 text-primary/60 animate-spin mb-4" />
                  <p className="text-primary font-medium">Uploading document...</p>
                </div>
              ) : status === 'processing' ? (
                <div className="flex flex-col items-center py-4">
                  <div className="relative w-10 h-10 mb-4">
                    <Loader2 className="w-10 h-10 text-primary/60 animate-spin absolute inset-0" />
                    <FileText className="w-5 h-5 text-primary absolute inset-0 m-auto" />
                  </div>
                  <p className="text-primary font-medium">Reading your bill...</p>
                  <p className="text-sm text-primary/50 mt-1">Finding the period, charges and usage. This takes a few seconds.</p>
                </div>
              ) : (
                <div className="flex flex-col items-center py-4">
                  <div className="w-16 h-16 bg-primary/[0.05] rounded-full flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8 text-[#4F8A5B]" />
                  </div>
                  <p className="text-primary font-medium mb-1">Bill read</p>
                  <p className="text-sm text-primary/50">{readNote || 'Check the figures below and edit any that look wrong.'}</p>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setStatus('idle');
                    }}
                    className="mt-4 text-sm text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary font-medium"
                  >
                    Upload another bill
                  </button>
                </div>
              )}
            </div>

            {/* Manual Input Option */}
            {(status === 'idle' || status === 'error') && (
              <div className="mt-6">
                <button 
                  onClick={() => setManualInputMode(!manualInputMode)}
                  className="text-sm text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary font-medium flex items-center gap-1"
                >
                  {manualInputMode ? 'Hide manual entry' : 'Enter bill totals by hand'}
                </button>
                
                {manualInputMode && (
                  <motion.form 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="mt-4 space-y-4 bg-black/5 p-5 rounded-2xl"
                    onSubmit={handleManualSubmit}
                  >
                    <div>
                      <label className="block text-sm font-medium text-primary/70 mb-1">Billing Period</label>
                      <input 
                        type="month" 
                        value={manualBillingPeriod}
                        onChange={(e) => setManualBillingPeriod(e.target.value)}
                        className="w-full px-4 py-2 rounded-xl border border-black/10 focus:border-primary/40 focus:ring-1 focus:ring-primary/20 outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-primary/70 mb-1">Total Monthly Cost ($)</label>
                      <input 
                        type="number" 
                        value={manualCost}
                        onChange={(e) => setManualCost(e.target.value)}
                        className="w-full px-4 py-2 rounded-xl border border-black/10 focus:border-primary/40 focus:ring-1 focus:ring-primary/20 outline-none"
                        placeholder="e.g. 1500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-primary/70 mb-1">Total usage (kWh, or therms for gas)</label>
                      <input 
                        type="number" 
                        value={manualUsage}
                        onChange={(e) => setManualUsage(e.target.value)}
                        className="w-full px-4 py-2 rounded-xl border border-black/10 focus:border-primary/40 focus:ring-1 focus:ring-primary/20 outline-none"
                        placeholder="e.g. 12000"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-primary/70 mb-1">Provider (Optional)</label>
                      <input 
                        type="text" 
                        value={manualProvider}
                        onChange={(e) => setManualProvider(e.target.value)}
                        className="w-full px-4 py-2 rounded-xl border border-black/10 focus:border-primary/40 focus:ring-1 focus:ring-primary/20 outline-none"
                        placeholder="e.g. ComEd"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-primary/70 mb-1">HVAC Type (Optional)</label>
                      <BrandSelect 
                        value={manualHvacType}
                        onChange={(e) => setManualHvacType(e.target.value)}
                        className="w-full px-4 py-2 rounded-xl border border-black/10 focus:border-primary/40 focus:ring-1 focus:ring-primary/20 outline-none bg-white"
                      >
                        <option value="">Select HVAC Type</option>
                        <option value="rtu">Rooftop Units (RTU)</option>
                        <option value="chiller_boiler">Chiller & Boiler</option>
                        <option value="vav">Variable Air Volume (VAV)</option>
                        <option value="heat_pump">Heat Pump</option>
                        <option value="split_system">Split System</option>
                        <option value="other">Other</option>
                      </BrandSelect>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-primary/70 mb-1">Occupancy (Optional)</label>
                      <input 
                        type="number" 
                        value={manualOccupancy}
                        onChange={(e) => setManualOccupancy(e.target.value)}
                        className="w-full px-4 py-2 rounded-xl border border-black/10 focus:border-primary/40 focus:ring-1 focus:ring-primary/20 outline-none"
                        placeholder="e.g. 150 (Number of people)"
                      />
                    </div>
                    <button 
                      type="submit"
                      className="w-full bg-primary text-white font-medium py-2.5 rounded-xl hover:bg-primary/90 transition-colors"
                    >
                      Save Manual Entry
                    </button>
                  </motion.form>
                )}
              </div>
            )}

            {/* Extracted Data Preview */}
            {status === 'completed' && extractedData && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 bg-bg rounded-2xl p-5 border border-black/5"
              >
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium text-primary flex items-center gap-2">
                    <FileText className="w-4 h-4 text-primary/60" />
                    From your bill
                  </h4>
                  <span className="text-[11px] text-primary/55 whitespace-nowrap">Edit below if anything is off</span>
                  
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-primary/50 mb-1">Provider</p>
                    <p className="font-medium text-primary">{extractedData.provider}</p>
                  </div>
                  <div>
                    <p className="text-xs text-primary/50 mb-1">Billing Period</p>
                    <p className="font-medium text-primary">{extractedData.billingPeriod}</p>
                  </div>
                  <div>
                    <p className="text-xs text-primary/50 mb-1">Usage</p>
                    <p className="font-medium text-primary">{extractedData.usageKwh.toLocaleString()} {extractedData.unit || 'kWh'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-primary/50 mb-1">Total Cost</p>
                    <p className="font-medium text-primary">{formatCurrency(extractedData.totalCost)}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Before vs After Analysis */}
          <div>
            <h4 className="font-medium text-primary mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary/50" />
              What your bills change
            </h4>
            
            {!refinedFinancials ? (
              <div className="h-[300px] border border-black/5 rounded-2xl bg-bg/50 flex flex-col items-center justify-center text-center p-6">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-4">
                  <BarChart3 className="w-6 h-6 text-primary/30" />
                </div>
                <p className="text-primary/60 font-medium">No bills yet</p>
                <p className="text-sm text-primary/40 mt-2 max-w-xs">
                  Upload a bill to see how real data refines your savings potential and building value.
                </p>
              </div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4"
              >
                {/* Comparison Cards */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-black/5 rounded-2xl p-4 opacity-70">
                    <p className="text-xs font-medium text-primary/60 mb-2 uppercase tracking-wider">Original Estimate</p>
                    <div className="space-y-3">
                      <div>
                        <MetricTooltip title="Annual Energy Cost" tooltip="The initial benchmark estimate for your yearly energy spend." titleClassName="text-xs text-primary/50" align="left" className="mb-0" />
                        <p className="text-lg font-semibold text-primary line-through">{formatCurrency(currentFinancials.totalAnnualCost)}</p>
                      </div>
                      <div>
                        <MetricTooltip title="NOI Impact" tooltip="The initial estimated increase to Net Operating Income from energy savings." titleClassName="text-xs text-primary/50" align="left" className="mb-0" />
                        <p className="text-lg font-semibold text-primary line-through">{formatCurrency(currentFinancials.increasedNOI)}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-primary/[0.05] border border-black/[0.06] rounded-2xl p-4">
                    <p className="text-xs font-medium text-[#4F8A5B] mb-2 uppercase tracking-wider flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Refined Data
                    </p>
                    <div className="space-y-3">
                      <div>
                        <MetricTooltip title="Annual Energy Cost" tooltip="The refined calculation of your annual energy spend based on actual bill data." titleClassName="text-xs text-primary/70" align="left" className="mb-0" />
                        <p className="text-xl font-bold text-primary">{formatCurrency(refinedFinancials.totalAnnualCost)}</p>
                      </div>
                      <div>
                        <MetricTooltip title="NOI Impact" tooltip="The refined projected increase to Net Operating Income from achieving energy efficiency." titleClassName="text-xs text-primary/70" align="left" className="mb-0" />
                        <p className="text-xl font-bold text-primary">{formatCurrency(refinedFinancials.increasedNOI)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-[#F6F5EC] border border-black/[0.06] rounded-2xl p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 text-primary/50" />
                    </div>
                    <div>
                      <MetricTooltip title="Updated Building Value Increase" tooltip="The estimated increase in building asset value based on refined NOI." titleClassName="text-sm text-primary font-medium" align="left" className="mb-0" />
                      <div className="flex items-baseline gap-2 mt-1">
                        <p className="text-2xl font-bold text-primary">{formatCurrency(refinedFinancials.increasedBuildingValue)}</p>
                        <p className="text-sm text-primary/50 line-through">{formatCurrency(currentFinancials.increasedBuildingValue)}</p>
                      </div>
                      <p className="text-xs text-primary/70 mt-2">
                        Based on your actual utility rates, your potential asset value increase is {refinedFinancials.increasedBuildingValue > currentFinancials.increasedBuildingValue ? 'higher' : 'lower'} than the initial benchmark estimate.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Historical Tracking */}
      {historicalBills.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-5 sm:p-6 border border-black/[0.06]"
        >
          <div className="flex items-center justify-between mb-6">
            <h4 className="font-medium text-primary text-lg">Historical Bills & Trend Analysis</h4>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-primary/40" />
                <BrandSelect
                  value={selectedYear}
                  onChange={(e) => {
                    setSelectedYear(e.target.value);
                    setSelectedMonth('all');
                  }}
                  className="bg-transparent text-sm font-medium text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary outline-none cursor-pointer p-0 m-0 border-none appearance-none"
                  style={{ paddingRight: '0.5rem' }}
                >
                  <option value="all">All Years</option>
                  {availableYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </BrandSelect>
              </div>

              {selectedYear !== 'all' && (
                <div className="flex items-center gap-2">
                  <BrandSelect
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="bg-transparent text-sm font-medium text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary outline-none cursor-pointer p-0 m-0 border-none appearance-none"
                    style={{ paddingRight: '0.25rem' }}
                  >
                    <option value="all">All Months</option>
                    <option value="0">January</option>
                    <option value="1">February</option>
                    <option value="2">March</option>
                    <option value="3">April</option>
                    <option value="4">May</option>
                    <option value="5">June</option>
                    <option value="6">July</option>
                    <option value="7">August</option>
                    <option value="8">September</option>
                    <option value="9">October</option>
                    <option value="10">November</option>
                    <option value="11">December</option>
                  </BrandSelect>
                </div>
              )}
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/5">
                  <th className="pb-3 text-sm font-medium text-primary/60">Billing Period</th>
                  <th className="pb-3 text-sm font-medium text-primary/60">Provider</th>
                  <th className="pb-3 text-sm font-medium text-primary/60 text-right">Usage</th>
                  <th className="pb-3 text-sm font-medium text-primary/60 text-right">Total Cost</th>
                  <th className="pb-3 text-sm font-medium text-primary/60 text-center">Status</th>
                  <th className="pb-3 text-sm font-medium text-primary/60 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBills.map((bill, index) => {
                  const idx = historicalBills.indexOf(bill);
                  return (
                  <tr 
                    key={idx} 
                    className="group border-b border-black/5 last:border-0 hover:bg-black/[0.02] transition-colors cursor-pointer"
                    onClick={() => {
                      if (editingIdx === null) {
                        setExtractedData(bill);
                        recalculateFinancials(historicalBills, bill.billingPeriod);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                  >
                    {editingIdx === idx ? (
                      <>
                        <td className="py-2 px-2" onClick={(e) => e.stopPropagation()}>
                          <input 
                            type="text" 
                            value={editForm?.billingPeriod || ''} 
                            onChange={(e) => setEditForm(prev => prev ? {...prev, billingPeriod: e.target.value} : null)}
                            className="w-full px-2 py-1 text-sm border-b border-black/10 focus:border-primary/40 outline-none bg-transparent"
                          />
                        </td>
                        <td className="py-2 px-2" onClick={(e) => e.stopPropagation()}>
                          <input 
                            type="text" 
                            value={editForm?.provider || ''} 
                            onChange={(e) => setEditForm(prev => prev ? {...prev, provider: e.target.value} : null)}
                            className="w-full px-2 py-1 text-sm border-b border-black/10 focus:border-primary/40 outline-none bg-transparent"
                          />
                        </td>
                        <td className="py-2 px-2" onClick={(e) => e.stopPropagation()}>
                          <input 
                            type="number" 
                            value={editForm?.usageKwh || ''} 
                            onChange={(e) => setEditForm(prev => prev ? {...prev, usageKwh: parseFloat(e.target.value) || 0} : null)}
                            className="w-full px-2 py-1 text-sm border-b border-black/10 focus:border-primary/40 outline-none bg-transparent text-right"
                          />
                        </td>
                        <td className="py-2 px-2" onClick={(e) => e.stopPropagation()}>
                          <input 
                            type="number" 
                            value={editForm?.totalCost || ''} 
                            onChange={(e) => setEditForm(prev => prev ? {...prev, totalCost: parseFloat(e.target.value) || 0} : null)}
                            className="w-full px-2 py-1 text-sm border-b border-black/10 focus:border-primary/40 outline-none bg-transparent text-right"
                          />
                        </td>
                        <td className="py-2 text-center text-sm text-primary/50" onClick={(e) => e.stopPropagation()}>Editing</td>
                        <td className="py-2 text-right px-2" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={(e) => { e.stopPropagation(); handleSaveEdit(idx); }} className="p-1 px-2 text-[#4F8A5B] hover:bg-primary/[0.05] rounded border border-transparent hover:border-black/10 transition-colors"><Check className="w-4 h-4" /></button>
                            <button onClick={(e) => { e.stopPropagation(); handleCancelEdit(); }} className="p-1 px-2 text-rose-500 hover:bg-rose-50 rounded border border-transparent hover:border-rose-200 transition-colors"><X className="w-4 h-4" /></button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-4 text-sm font-medium text-primary px-2">{bill.billingPeriod}</td>
                        <td className="py-4 text-sm text-primary/70 px-2">{bill.provider}</td>
                        <td className="py-4 text-sm text-primary/70 text-right px-2">{bill.usageKwh.toLocaleString()} {bill.unit || 'kWh'}</td>
                        <td className="py-4 text-sm font-medium text-primary text-right px-2">{formatCurrency(bill.totalCost)}</td>
                        <td className="py-4 text-center px-2">
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-primary/[0.06] text-primary/70 text-xs font-medium rounded-full">
                            <FileText className="w-3 h-3" /> {bill.provider === 'Unknown' || !bill.unit ? 'Entered' : 'From bill'}
                          </span>
                        </td>
                        <td className="py-4 text-right px-2" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1 transition-opacity">
                            <button onClick={(e) => { e.stopPropagation(); handleEdit(idx, bill); }} className="p-1.5 text-primary/40 hover:text-primary hover:bg-primary/5 rounded transition-colors" title="Edit">
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); handleDelete(idx); }} className="p-1.5 text-primary/40 hover:text-rose-500 hover:bg-rose-50 rounded transition-colors" title="Delete">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </div>
  );
}
