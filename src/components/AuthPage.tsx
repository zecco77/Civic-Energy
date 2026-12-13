import { useEffect, useState, FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff } from '../icons';
import { Logo } from './Logo';
import { mode, getSession, getProfile, saveProfile, signInEmail, signUpEmail, signInGoogle, claudeIdentity, signInClaude, Session } from '../lib/backend';
import { BrandSelect } from './Select';

const input = 'w-full px-4 py-3 bg-bg border border-black/10 rounded-xl text-base text-primary focus:outline-none focus:ring-2 focus:ring-accent';

function friendly(err: any): string {
  const code: string = err?.code || '';
  if (code.includes('network-request-failed')) return 'Could not reach the sign-in service. Check your connection and try again.';
  if (code.includes('email-already-in-use')) return 'An account with this email already exists. Log in instead.';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'Email or password is incorrect.';
  if (code.includes('weak-password')) return 'Use a password of at least 6 characters.';
  return err?.message || 'Something went wrong. Please try again.';
}

export function AuthPage({ kind }: { kind: 'signup' | 'login' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from || '/profile';
  const isClaude = mode() === 'claude';

  const [session, setSession] = useState<Session | null>(null);
  const [identity, setIdentity] = useState<Session | null>(null);
  const [tick, setTick] = useState(0);
  const [checking, setChecking] = useState(isClaude);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('Building owner');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isClaude) return;
    let alive = true;
    const timer = setTimeout(() => alive && setChecking(false), 10000);
    (async () => {
      try {
        const s = await getSession();
        if (!alive) return;
        setSession(s);
        if (!s) setIdentity(await claudeIdentity().catch(() => null));
        if (s) {
          const p = await getProfile().catch(() => null);
          if (!alive) return;
          if (p) { navigate(from, { replace: true }); return; }
          const [f, ...rest] = (s.name || '').split(' ');
          setFirstName(f || '');
          setLastName(rest.join(' '));
        }
      } finally {
        clearTimeout(timer);
        if (alive) setChecking(false);
      }
    })();
    return () => { alive = false; clearTimeout(timer); };
  }, [isClaude, tick]);

  const finishClaude = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      await saveProfile({ firstName, lastName, company, role });
      navigate(from, { replace: true });
    } catch (err) {
      setError(friendly(err));
    } finally { setBusy(false); }
  };

  const submitFirebase = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      if (kind === 'signup') await signUpEmail(email, password, firstName, lastName);
      else await signInEmail(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(friendly(err));
    } finally { setBusy(false); }
  };

  const google = async () => {
    setBusy(true); setError(null);
    try { await signInGoogle(); navigate(from, { replace: true }); }
    catch (err: any) { if (!String(err?.code).includes('popup-closed')) setError(friendly(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-bg text-primary">
      <div className="relative w-full md:w-1/2 min-h-[260px] md:min-h-screen overflow-hidden text-white flex flex-col p-8 md:p-14" style={{ background: '#16302B' }}>
        <img src="./heat-tower.jpg" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: '60% 40%' }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(14,36,32,0.75) 0%, rgba(14,36,32,0.15) 30%, rgba(14,36,32,0.2) 55%, rgba(14,36,32,0.92) 82%)' }} />
        <div className="absolute inset-0 md:hidden" style={{ background: 'rgba(14,36,32,0.5)' }} />
        <Link to="/" className="relative"><Logo inverse className="h-8 w-auto" /></Link>

        {/* Liquid glass mini card: a real City record */}
        <div className="relative flex-1 hidden md:flex items-center justify-center">
          <div className="w-[300px] rounded-[28px] p-5 text-[#082E29] border-[1.5px] border-white/80 backdrop-blur-2xl backdrop-saturate-150" style={{ background: 'linear-gradient(145deg, rgba(255,255,255,0.88), rgba(255,255,255,0.62))', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(255,255,255,0.35), 0 24px 60px rgba(0,0,0,0.35)' }}>
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium">Willis Tower</span>
              <span className="flex items-center gap-1.5 rounded-full bg-white/80 border border-white px-2 py-0.5 text-[11px]"><span className="w-1.5 h-1.5 rounded-full" style={{ background: '#FF7500' }} />2023</span>
            </div>
            <p className="font-geist text-[34px] tracking-[-0.03em] leading-none mt-4">103.7</p>
            <p className="text-[11px] text-[#082E29]/55 mt-1">kBtu per sq ft, City of Chicago record</p>
            <div className="mt-4 flex items-center justify-between text-[12px]"><span>ENERGY STAR</span><span className="font-medium">32 / 100</span></div>
            <div className="relative h-1.5 rounded-full bg-[#082E29]/10 mt-1.5"><div className="h-full rounded-full" style={{ width: '32%', background: '#FF7500' }} /><span className="absolute -top-[3px] h-3 w-[2px] rounded bg-[#082E29]/70" style={{ left: '75%' }} /></div>
          </div>
        </div>

        <div className="relative mt-auto pt-24 md:pt-0">
          <h1 className="font-geist text-3xl md:text-[40px] font-medium tracking-tight leading-[1.08]">Save your buildings.<br />Track your savings.</h1>
          <p className="text-sm text-white/65 mt-3">3,852 Chicago buildings. Free to start.</p>
        </div>
      </div>

      <div className="w-full md:w-1/2 bg-white flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-6">
          <h2 className="text-2xl font-semibold tracking-tight text-center">
            {kind === 'signup' ? 'Create your free account' : 'Welcome back'}
          </h2>

          {error && <div className="p-4 rounded-xl bg-rose-50 text-rose-700 text-sm text-center" role="alert">{error}</div>}

          {isClaude ? (
            checking ? (
              <p className="text-center text-primary/60">Checking your account...</p>
            ) : session ? (
              <form className="space-y-4" onSubmit={finishClaude}>
                <p className="text-sm text-primary/70 text-center">
                  You're signed in with your Claude account{session.email ? ` (${session.email})` : ''}. No password needed. Add a few details to finish.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="a-first" className="block text-sm font-medium text-primary/70 mb-1">First name</label>
                    <input id="a-first" required className={input} value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="a-last" className="block text-sm font-medium text-primary/70 mb-1">Last name</label>
                    <input id="a-last" className={input} value={lastName} onChange={(e) => setLastName(e.target.value)} />
                  </div>
                </div>
                <div>
                  <label htmlFor="a-company" className="block text-sm font-medium text-primary/70 mb-1">Company (optional)</label>
                  <input id="a-company" className={input} value={company} onChange={(e) => setCompany(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="a-role" className="block text-sm font-medium text-primary/70 mb-1">I am a</label>
                  <BrandSelect id="a-role" className={input} value={role} onChange={(e) => setRole(e.target.value)}>
                    {['Building owner', 'Property or facility manager', 'Condo board member', 'Small business owner', 'Homeowner', 'Contractor', 'Other'].map((r) => <option key={r}>{r}</option>)}
                  </BrandSelect>
                </div>
                <button type="submit" disabled={busy} className="w-full bg-accent hover:bg-accent-dark disabled:opacity-60 text-white py-3.5 rounded-full font-medium min-h-[44px]">
                  {busy ? 'Saving...' : 'Continue'}
                </button>
              </form>
            ) : identity ? (
              <div className="text-center space-y-4">
                <p className="text-primary/70">You signed out on this device. Continue with your Claude account{identity.email ? ` (${identity.email})` : ''} to see your buildings, reports and agreements.</p>
                <button onClick={async () => { setBusy(true); await signInClaude(); setChecking(true); setTick((t) => t + 1); setBusy(false); }} disabled={busy} className="w-full bg-primary text-white py-3.5 rounded-full font-medium min-h-[44px]">
                  {busy ? 'Signing in...' : `Continue as ${identity.name || identity.email || 'your Claude account'}`}
                </button>
              </div>
            ) : (
              <div className="text-center space-y-4">
                <p className="text-primary/70">Accounts on this page use your Claude sign-in. Open it while signed in to Claude, or ask the owner to share it with you, to save buildings.</p>
                <p className="text-primary/70">Everything else works without an account.</p>
                <Link to="/search" className="inline-flex bg-accent text-white px-6 py-3 rounded-full font-medium min-h-[44px] items-center">Find my building</Link>
              </div>
            )
          ) : (
            <>
              <form className="space-y-4" onSubmit={submitFirebase}>
                {kind === 'signup' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="f-first" className="block text-sm font-medium text-primary/70 mb-1">First name</label>
                      <input id="f-first" required className={input} value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                    </div>
                    <div>
                      <label htmlFor="f-last" className="block text-sm font-medium text-primary/70 mb-1">Last name</label>
                      <input id="f-last" className={input} value={lastName} onChange={(e) => setLastName(e.target.value)} />
                    </div>
                  </div>
                )}
                <div>
                  <label htmlFor="f-email" className="block text-sm font-medium text-primary/70 mb-1">Email</label>
                  <input id="f-email" type="email" required autoComplete="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="f-pass" className="block text-sm font-medium text-primary/70 mb-1">Password</label>
                  <div className="relative">
                    <input id="f-pass" type={show ? 'text' : 'password'} required minLength={6} autoComplete={kind === 'signup' ? 'new-password' : 'current-password'} className={input} value={password} onChange={(e) => setPassword(e.target.value)} />
                    <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 p-2" aria-label={show ? 'Hide password' : 'Show password'}>
                      {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={busy} className="w-full bg-accent hover:bg-accent-dark disabled:opacity-60 text-white py-3.5 rounded-full font-medium min-h-[44px]">
                  {busy ? 'Please wait...' : kind === 'signup' ? 'Create account' : 'Log in'}
                </button>
              </form>
              <button onClick={google} disabled={busy} className="w-full border border-black/10 py-3.5 rounded-full font-medium hover:bg-black/5 min-h-[44px]">
                Continue with Google
              </button>
            </>
          )}

          <p className="text-center text-sm text-primary/60">
            {kind === 'signup' ? <>Already have an account? <Link to="/login" className="underline text-primary">Log in</Link></> : <>New here? <Link to="/signup" className="underline text-primary">Create a free account</Link></>}
          </p>
        </div>
      </div>
    </div>
  );
}
