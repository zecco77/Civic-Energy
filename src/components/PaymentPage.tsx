import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check } from '../icons';
import { Stamp } from '../icons';
import { Logo } from './Logo';
import { QuoteRequest } from './QuoteRequest';
import { onSession, getProfile, addRecord, Session, isPermissionError, offlineRef } from '../lib/backend';
import { BrandSelect } from './Select';

/*
  Order the $149 building report. The order is saved to the owner's account and Civic is emailed.
  No card details are taken on this site. To take payment online, paste a payment link from your
  payment provider (for example a Stripe Payment Link) into REPORT_PAYMENT_LINK.
*/
export const REPORT_PRICE = 149;
export const REPORT_PAYMENT_LINK = '';

const PURPOSES = ['Condo or co-op board', 'Lender or refinancing', 'Tenants', 'Insurer', 'Benchmarking compliance', 'My own planning'];
const INK = '#082E29';

export function PaymentPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [org, setOrg] = useState('');
  const [address, setAddress] = useState('');
  const [buildingName, setBuildingName] = useState('');
  const [purpose, setPurpose] = useState(PURPOSES[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ id: string; status: string } | null>(null);
  const [mail, setMail] = useState<string | null>(null);

  // the building the owner last opened, if any
  useEffect(() => {
    try {
      const b = JSON.parse(sessionStorage.getItem('civic:building') || 'null');
      if (b) { setAddress(b.address || ''); setBuildingName(b.property_name || ''); }
    } catch { /* storage unavailable */ }
  }, []);
  useEffect(() => onSession(async (s) => {
    setSession(s);
    if (s) {
      const p = await getProfile().catch(() => null);
      setName(p ? `${p.firstName || ''} ${p.lastName || ''}`.trim() || s.name : s.name);
      setEmail(s.email || '');
      if (p?.company) setOrg(p.company);
    }
  }), []);

  const orderText = (id: string) => [
    `Building report order (${id})`,
    '',
    `Building: ${buildingName ? `${buildingName}, ` : ''}${address}, Chicago, IL`,
    `For: ${purpose}`,
    `Price: $${REPORT_PRICE}, one time`,
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    org ? `Company: ${org}` : '',
    '',
    REPORT_PAYMENT_LINK ? 'I have paid through the payment link.' : 'Please send me an invoice for the report.',
  ].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const status = REPORT_PAYMENT_LINK ? 'Awaiting payment' : 'Invoice requested';
      const id = await addRecord('orders', { kind: 'Building report', price: REPORT_PRICE, building: buildingName, address, purpose, name, email, company: org, status });
      setDone({ id, status });
      if (REPORT_PAYMENT_LINK) window.open(REPORT_PAYMENT_LINK, '_blank', 'noopener');
      setMail(orderText(id.slice(0, 8).toUpperCase()));
    } catch (err: any) {
      if (isPermissionError(err)) {
        // The order could not be saved to the account: send it by email instead, so the customer is never blocked.
        const ref = offlineRef();
        setDone({ id: ref, status: 'Sent to Civic by email' });
        setMail(orderText(ref));
      } else setError(err?.message || 'Could not save the order. Please try again.');
    } finally { setBusy(false); }
  };

  const input = 'w-full px-4 py-3 bg-[#F6F5EC] border border-black/10 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-[#082E29]/20';

  return (
    <div className="min-h-screen bg-[#F6F5EC] text-primary flex flex-col">
      {mail && <QuoteRequest title="Send the order to Civic" subject="Building report order" text={mail} onClose={() => setMail(null)} />}
      <nav className="px-6 h-16 border-b border-primary/10">
        <div className="max-w-6xl mx-auto h-full flex justify-between items-center">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-primary/60 hover:text-primary min-h-[44px]"><ArrowLeft className="w-5 h-5" /> Back</button>
          <Link to="/"><Logo className="h-8 w-auto" /></Link>
          <div className="w-16" />
        </div>
      </nav>

      <main className="flex-grow px-6 py-12">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_1fr] gap-12">
          <div>
            <Stamp name="FileText" label="$149 report" tone="green" width={128} />
            <p className="font-geist-mono text-[11px] uppercase tracking-[0.2em] text-primary/50 mt-8">Building report</p>
            <h1 className="font-geist text-[40px] sm:text-[52px] leading-[1.02] tracking-[-0.03em] mt-4">Your building's insights, on paper.</h1>
            <p className="text-lg text-primary/60 mt-5 max-w-lg">Everything on the dashboard is free, including a printable data sheet. The report is reviewed by a Civic analyst, with your bills folded in if you share them, and signed off as a PDF you can hand to a board, lender, tenant or insurer.</p>
            <div className="mt-8 border-t border-dashed border-primary/20 pt-6 space-y-3">
              {['Yearly spend, likely waste and the comparison with similar Chicago buildings', 'Every fix with its cost, payback and the ComEd or Peoples Gas rebate', 'The contractor trade for each fix and what to do next', 'Every figure labelled with its source and how sure it is'].map((t) => (
                <p key={t} className="flex gap-3 text-sm text-primary/75"><Check className="w-5 h-5 shrink-0" />{t}</p>
              ))}
            </div>
            <div className="mt-8 flex items-baseline gap-3">
              <span className="font-geist text-4xl">${REPORT_PRICE}</span>
              <span className="text-sm text-primary/55">one time, per building</span>
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-black/[0.06] p-6 sm:p-8 self-start">
            {session === undefined ? (
              <p className="text-primary/60">Checking your account...</p>
            ) : !session ? (
              <div>
                <p className="font-geist text-2xl">Sign in to order</p>
                <p className="text-sm text-primary/60 mt-2">Orders are saved to your free account, so you can see their status any time.</p>
                <div className="flex flex-wrap gap-2 mt-6">
                  <Link to="/signup" state={{ from: '/payment' }} className="h-11 px-5 rounded-full text-white text-sm font-medium inline-flex items-center" style={{ background: INK }}>Create free account</Link>
                  <Link to="/login" state={{ from: '/payment' }} className="h-11 px-5 rounded-full border border-black/10 text-sm inline-flex items-center">Log in</Link>
                </div>
              </div>
            ) : done ? (
              <div>
                <p className="font-geist-mono text-[11px] uppercase tracking-[0.2em] text-primary/50">Order {done.id.slice(0, 8).toUpperCase()}</p>
                <p className="font-geist text-2xl mt-3">{done.id.startsWith('WEB') ? 'Order ready to send' : 'Order saved'}</p>
                <p className="text-sm text-primary/65 mt-2">{REPORT_PAYMENT_LINK ? 'Finish paying in the tab that opened. Civic sends the report once payment is confirmed.' : 'Send the order email so Civic can invoice you. The report follows once the invoice is paid.'}</p>
                <p className="text-sm mt-4">Status: <span className="font-medium">{done.status}</span></p>
                <div className="flex flex-wrap gap-2 mt-6">
                  <button onClick={() => setMail(orderText(done.id.slice(0, 8).toUpperCase()))} className="h-11 px-5 rounded-full text-white text-sm font-medium" style={{ background: INK }}>Email the order to Civic</button>
                  <Link to="/profile" className="h-11 px-5 rounded-full border border-black/10 text-sm inline-flex items-center">See my orders</Link>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <p className="font-geist text-2xl">Order the report</p>
                {error && <p className="text-sm text-[#C9584A]" role="alert">{error}</p>}
                <div>
                  <label htmlFor="r-addr" className="block text-sm text-primary/60 mb-1">Building address</label>
                  <input id="r-addr" required className={input} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="e.g. 233 S Wacker Dr" />
                </div>
                <div>
                  <label htmlFor="r-for" className="block text-sm text-primary/60 mb-1">Who is it for?</label>
                  <BrandSelect id="r-for" className={input} value={purpose} onChange={(e) => setPurpose(e.target.value)}>{PURPOSES.map((p) => <option key={p}>{p}</option>)}</BrandSelect>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="r-name" className="block text-sm text-primary/60 mb-1">Your name</label>
                    <input id="r-name" required className={input} value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="r-email" className="block text-sm text-primary/60 mb-1">Email for the report</label>
                    <input id="r-email" type="email" required className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                </div>
                <div>
                  <label htmlFor="r-org" className="block text-sm text-primary/60 mb-1">Company or owner (optional)</label>
                  <input id="r-org" className={input} value={org} onChange={(e) => setOrg(e.target.value)} />
                </div>
                <button type="submit" disabled={busy} className="w-full h-12 rounded-full text-white font-medium disabled:opacity-60" style={{ background: INK }}>
                  {busy ? 'Saving...' : REPORT_PAYMENT_LINK ? `Pay $${REPORT_PRICE}` : `Order for $${REPORT_PRICE}`}
                </button>
                <p className="text-xs text-primary/45 text-center">{REPORT_PAYMENT_LINK ? 'Payment opens on the payment provider’s page. No card details are entered on this site.' : 'Civic emails you an invoice. No card details are entered on this site.'}</p>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
