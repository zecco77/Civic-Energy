import { PageHero } from './brand';
import { isPermissionError, offlineRef } from '../lib/backend';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check, FileText, Handshake, AlertTriangle } from '../icons';
import { BenchmarkingData } from '../services/chicagoData';
import { calculateFinancials, formatCurrency } from '../services/financials';
import { LICENSE_LOOKUP_URL } from '../data/contractors';
import { onSession, addRecord, Session } from '../lib/backend';
import { QuoteRequest } from './QuoteRequest';
import { BrandSelect } from './Select';

interface Plan { actions: string[]; savings: number; cost: number }

function readPlan(): Plan | null {
  try {
    const raw = sessionStorage.getItem('civic-plan');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const inputCls = 'w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-base text-primary focus:outline-none focus:ring-2 focus:ring-accent';

export function AgreementPage({ building }: { building: BenchmarkingData | null }) {
  const plan = useMemo(readPlan, []);
  const fin = useMemo(() => (building ? calculateFinancials(building) : null), [building]);

  const [tab, setTab] = useState<'owner' | 'contractor'>('owner');
  const [owner, setOwner] = useState('');
  const [property, setProperty] = useState(building ? `${building.property_name || building.address}, ${building.address}${(building.city || 'chicago') === 'chicago' ? ', Chicago, IL' : ''}` : '');
  const [share, setShare] = useState(10);
  const [term, setTerm] = useState(36);
  const [baseline, setBaseline] = useState(fin ? Math.round(fin.totalAnnualCost) : 0);
  const [cap, setCap] = useState(fin ? Math.round(fin.savingsPotential * 0.3) : 0);
  const [contractor, setContractor] = useState('');
  const [referral, setReferral] = useState(7);
  const [copied, setCopied] = useState(false);
  // signing
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => onSession(setSession), []);
  const [signer, setSigner] = useState('');
  const [signerTitle, setSignerTitle] = useState('Owner');
  const [authorised, setAuthorised] = useState(false);
  const [signed, setSigned] = useState<{ id: string; at: string } | null>(null);
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState('');
  const [mail, setMail] = useState<string | null>(null);

  const actions = plan && plan.actions.length ? plan.actions : ['Measures to be listed in Schedule A after site review'];
  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const ownerText = `SHARED SAVINGS AGREEMENT (TEMPLATE)

Date: ${dateStr}
Owner: ${owner || '[Owner legal name]'}
Property: ${property || '[Property address, city, state]'}
Provider: Civic Energy ("Civic")

1. Purpose
Civic will identify energy savings at the Property, connect the Owner with licensed contractors to carry out selected measures, and measure and verify the resulting savings. Civic is paid only from verified savings.

2. Measures (Schedule A)
${actions.map((a, i) => `   ${i + 1}. ${a}`).join('\n')}
${plan && plan.cost > 0 ? `   Civic estimate: ${formatCurrency(plan.cost)} project cost, ${formatCurrency(plan.savings)} per year in savings. Estimates only; contractor quotes govern.\n` : ''}
3. Baseline
The baseline is the Property's weather-adjusted energy cost for the 12 months before work begins, taken from utility bills or utility data the Owner shares${building?.data_year ? ` and checked against the city benchmarking record for ${building.data_year}` : ''}. Starting estimate: ${baseline > 0 ? formatCurrency(baseline) : '[amount]'} per year. The final baseline is fixed in writing before any measure is installed.

4. Measurement and verification
Savings are calculated each quarter by comparing actual utility use with the baseline, adjusted for weather and for changes in occupancy or operating hours, following the International Performance Measurement and Verification Protocol (IPMVP). The Owner authorizes Civic to receive utility data for the Property during the term.

5. Fees
The Owner pays Civic ${share}% of verified savings, invoiced quarterly, for ${term} months from the completion of the first measure. Total fees in any 12-month period will not exceed ${cap > 0 ? formatCurrency(cap) : '[cap]'}. If there are no verified savings in a quarter, no fee is due for that quarter.

6. Contractor work
Each measure is carried out under a separate contract between the Owner and a contractor holding an active license where the work is done. Civic is not a party to those contracts and is not responsible for the contractor's workmanship, permits or warranties. The Owner may choose any contractor.

7. Rebates and financing
Utility rebates and any PACE financing belong to the Owner. Civic will help prepare applications. Rebates are not counted as savings for fee purposes.

8. Term and ending early
This agreement runs for ${term} months after the first measure is completed. Either party may end it with 60 days' written notice. If the Owner ends it early, fees remain due for savings verified up to the end date.

9. Confidentiality
Civic will use the Property's data only to deliver this agreement and, in anonymized form, to improve its estimates.

10. Not legal advice
This is a template. Both parties should have it reviewed by an attorney licensed in Illinois before signing.

${signed && tab === 'owner' ? `Owner signature: /s/ ${signer}, ${signerTitle} (signed electronically ${signed.at.slice(0, 10)})` : 'Owner signature: ______________________   Date: __________'}
Civic Energy signature: _______________   Date: __________ (countersigned after review)`;

  const contractorText = `CONTRACTOR PARTNER AGREEMENT (TEMPLATE)

Date: ${dateStr}
Contractor: ${contractor || '[Contractor legal name]'}
Civic Energy ("Civic")

1. Introductions
Civic may introduce building owners to the Contractor for work in the Contractor's specialties. Owners are free to choose any contractor.

2. Requirements
The Contractor keeps an active license where the work is done (for Chicago work, checked at ${LICENSE_LOOKUP_URL}), general liability insurance, and provides three references before the first introduction and on request after that.

3. Quotes and pricing
The Contractor responds to introductions within 2 business days with a written quote that lists equipment, labor, permits and the utility rebates the Contractor will file for the owner.

4. Referral fee
For each job the Contractor completes for an owner Civic introduced, the Contractor pays Civic ${referral}% of the invoiced job value within 30 days of being paid by the owner. No fee is due on jobs that are not completed.

5. Work and liability
The Contractor contracts directly with the owner and is solely responsible for workmanship, permits, safety and warranties.

6. Data for verification
With the owner's consent, the Contractor shares equipment specifications and completion dates so Civic can verify savings.

7. Quality
Civic may stop introductions after two unresolved owner complaints.

8. Term
Either party may end this agreement with 30 days' written notice. Referral fees remain due on jobs started before the end date.

9. Not legal advice
This is a template. Have it reviewed by an attorney licensed in Illinois before signing.

${signed && tab === 'contractor' ? `Contractor signature: /s/ ${signer}, ${signerTitle} (signed electronically ${signed.at.slice(0, 10)})` : 'Contractor signature: _________________   Date: __________'}
Civic Energy signature: _______________   Date: __________ (countersigned after review)`;

  const text = tab === 'owner' ? ownerText : contractorText;
  const party = tab === 'owner' ? owner : contractor;

  const sign = async () => {
    setSigning(true); setSignError('');
    try {
      const at = new Date().toISOString();
      const kind = tab === 'owner' ? 'Shared-savings agreement' : 'Contractor partner agreement';
      const status = 'Signed by you · awaiting Civic countersignature';
      const id = await addRecord('agreements', { kind, party, property: tab === 'owner' ? property : '', share, term, baseline, cap, referral, signer, signerTitle, signedAt: at, status, text });
      setSigned({ id, at });
      setMail([`${kind}: signed by ${signer} (${signerTitle}) for ${party}`, tab === 'owner' ? `Property: ${property}` : '', `Signed electronically: ${at.slice(0, 16).replace('T', ' ')} UTC`, `Reference: ${id.slice(0, 8).toUpperCase()}`, '', 'Please review and countersign.'].filter(Boolean).join('\n'));
    } catch (err: any) {
      if (isPermissionError(err)) {
        // Could not save to the account: keep the signature and send it to Civic by email instead.
        const at = new Date().toISOString(), id = offlineRef();
        const kind = tab === 'owner' ? 'Shared-savings agreement' : 'Contractor partner agreement';
        setSigned({ id, at });
        setMail([`${kind}: signed by ${signer} (${signerTitle}) for ${party}`, tab === 'owner' ? `Property: ${property}` : '', `Signed electronically: ${at.slice(0, 16).replace('T', ' ')} UTC`, `Reference: ${id}`, '', text].filter(Boolean).join('\n'));
      } else setSignError(err?.message || 'Could not save the signature. Please try again.');
    } finally { setSigning(false); }
  };
  const canSign = !!party.trim() && !!signer.trim() && authorised && (tab === 'contractor' || !!property.trim());

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="bg-bg text-primary min-h-screen">
      {mail && <QuoteRequest title="Tell Civic you signed" subject="Signed agreement for countersignature" text={mail} onClose={() => setMail(null)} />}
      <PageHero art="agreement" eyebrow="Agreements" title={<>No savings, no fee. In writing.</>} lead="The shared-savings agreement between a building owner and Civic, and the partner agreement Civic signs with each contractor. Fill in the details and sign online. Civic countersigns after review.">
        <div className="flex items-start gap-3 bg-[#FF7500]/10 border border-[#FF7500]/25 rounded-2xl p-4 max-w-2xl text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B76E00]" />
          <p>Templates, not legal advice. Have an attorney licensed in Illinois review the agreement before you sign.</p>
        </div>
      </PageHero>
      <div className="h-10" />

      <section className="pb-24 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="flex gap-2 mb-6 overflow-x-auto">
          <button onClick={() => setTab('owner')} className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium border min-h-[44px] ${tab === 'owner' ? 'bg-primary text-white border-primary' : 'bg-white border-black/10'}`}>
            <FileText className="w-4 h-4" /> Owner shared-savings agreement
          </button>
          <button onClick={() => setTab('contractor')} className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium border min-h-[44px] ${tab === 'contractor' ? 'bg-primary text-white border-primary' : 'bg-white border-black/10'}`}>
            <Handshake className="w-4 h-4" /> Contractor partner agreement
          </button>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] gap-6">
          <div className="bg-white rounded-3xl p-6 border border-black/5 space-y-4 h-fit">
            {tab === 'owner' ? (
              <>
                <div>
                  <label htmlFor="ag-owner" className="block text-sm font-medium text-primary/70 mb-1">Owner legal name</label>
                  <input id="ag-owner" className={inputCls} value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="e.g. 123 Main LLC" />
                </div>
                <div>
                  <label htmlFor="ag-property" className="block text-sm font-medium text-primary/70 mb-1">Property</label>
                  <input id="ag-property" className={inputCls} value={property} onChange={(e) => setProperty(e.target.value)} placeholder="Address, city, state" />
                </div>
                <div>
                  <label htmlFor="ag-share" className="block text-sm font-medium text-primary/70 mb-1">Civic share of verified savings: {share}%</label>
                  <input id="ag-share" type="range" min={10} max={20} step={1} value={share} onChange={(e) => setShare(+e.target.value)} className="w-full accent-[#FF7A00]" />
                </div>
                <div>
                  <label htmlFor="ag-term" className="block text-sm font-medium text-primary/70 mb-1">Term (months)</label>
                  <BrandSelect id="ag-term" className={inputCls} value={term} onChange={(e) => setTerm(+e.target.value)}>
                    {[24, 36, 48, 60].map((m) => <option key={m} value={m}>{m}</option>)}
                  </BrandSelect>
                </div>
                <div>
                  <label htmlFor="ag-baseline" className="block text-sm font-medium text-primary/70 mb-1">Starting baseline ($/yr)</label>
                  <input id="ag-baseline" type="number" min={0} className={inputCls} value={baseline || ''} onChange={(e) => setBaseline(+e.target.value)} />
                </div>
                <div>
                  <label htmlFor="ag-cap" className="block text-sm font-medium text-primary/70 mb-1">Yearly fee cap ($)</label>
                  <input id="ag-cap" type="number" min={0} className={inputCls} value={cap || ''} onChange={(e) => setCap(+e.target.value)} />
                </div>
                {!building && (
                  <p className="text-xs text-primary/50">Tip: <Link to="/search" className="underline">search your building</Link> first to fill in the baseline from city data.</p>
                )}
                {building && !plan && (
                  <p className="text-xs text-primary/50">Tip: pick actions in the dashboard's Action Plan, then press "Create savings agreement" to list them here.</p>
                )}
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="ag-contractor" className="block text-sm font-medium text-primary/70 mb-1">Contractor legal name</label>
                  <input id="ag-contractor" className={inputCls} value={contractor} onChange={(e) => setContractor(e.target.value)} placeholder="e.g. Example Heating LLC" />
                </div>
                <div>
                  <label htmlFor="ag-referral" className="block text-sm font-medium text-primary/70 mb-1">Referral fee: {referral}% of job value</label>
                  <input id="ag-referral" type="range" min={3} max={12} step={1} value={referral} onChange={(e) => setReferral(+e.target.value)} className="w-full accent-[#FF7A00]" />
                </div>
              </>
            )}
            <button onClick={copy} className="w-full flex items-center justify-center gap-2 bg-accent text-white rounded-2xl py-3 font-medium min-h-[44px]">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy agreement text'}
            </button>

            <div className="pt-4 mt-2 border-t border-dashed border-primary/20 space-y-3">
              <p className="font-geist-mono text-[10px] uppercase tracking-[0.18em] text-primary/50">Sign with Civic</p>
              {session === undefined ? (
                <p className="text-sm text-primary/60">Checking your account...</p>
              ) : !session ? (
                <div className="space-y-3">
                  <p className="text-sm text-primary/65">Sign in to sign the agreement. Your signed copy is kept in your account.</p>
                  <Link to="/login" state={{ from: '/agreement' }} className="w-full inline-flex items-center justify-center h-11 rounded-full bg-primary text-white text-sm font-medium">Log in to sign</Link>
                </div>
              ) : signed ? (
                <div className="space-y-3">
                  <p className="text-sm"><span className="font-medium">Signed</span> by {signer}, {signerTitle}, on {signed.at.slice(0, 10)}.</p>
                  <p className="text-xs text-primary/60">Reference {signed.id.slice(0, 8).toUpperCase()}. Civic countersigns after review and emails you the final copy.</p>
                                    <Link to="/profile" className="w-full inline-flex items-center justify-center h-11 rounded-full border border-black/10 text-sm">See it in my account</Link>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="ag-signer" className="block text-sm font-medium text-primary/70 mb-1">Your full name (your signature)</label>
                    <input id="ag-signer" className={inputCls} value={signer} onChange={(e) => setSigner(e.target.value)} placeholder="e.g. Jane Smith" />
                  </div>
                  <div>
                    <label htmlFor="ag-title" className="block text-sm font-medium text-primary/70 mb-1">Your title</label>
                    <input id="ag-title" className={inputCls} value={signerTitle} onChange={(e) => setSignerTitle(e.target.value)} />
                  </div>
                  <label className="flex gap-2 text-sm text-primary/75">
                    <input type="checkbox" checked={authorised} onChange={(e) => setAuthorised(e.target.checked)} className="mt-1" />
                    <span>I have read this agreement and I am authorised to sign it for {party.trim() || (tab === 'owner' ? 'the owner' : 'the contractor')}.</span>
                  </label>
                  {signError && <p className="text-sm text-[#C9584A]" role="alert">{signError}</p>}
                  <button onClick={sign} disabled={!canSign || signing} className="w-full h-11 rounded-full bg-primary text-white text-sm font-medium disabled:opacity-40">{signing ? 'Signing...' : 'Sign agreement'}</button>
                  {!canSign && <p className="text-xs text-primary/50">Fill in the {tab === 'owner' ? 'owner and property' : 'contractor name'}, your name, and tick the box to sign.</p>}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-black/5 p-6 md:p-8 min-w-0">
            <pre className="whitespace-pre-wrap break-words font-sans text-[15px] leading-relaxed text-primary">{text}</pre>
          </div>
        </div>
      </section>
    </div>
  );
}
