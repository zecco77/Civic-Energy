// One data layer for accounts, profiles and saved buildings.
// - Inside Claude (claude.ai artifact): uses the built-in Claude database and the
//   viewer's Claude sign-in. Free, nothing to configure, no passwords.
// - Anywhere else (your own hosting): uses Firebase Auth + Firestore, loaded on demand.

export type Mode = 'claude' | 'firebase';

export interface Session {
  id: string;
  name: string;
  email: string;
  provider: Mode;
}

export interface Profile {
  firstName: string;
  lastName: string;
  company?: string;
  role?: string;
  phone?: string;
  createdAt?: string;
}

export interface PortfolioRecord {
  id?: string;
  buildingId: string;
  propertyName: string;
  customName?: string;
  address: string;
  propertyType?: string;
  sqFt?: number;
  yearBuilt?: number;
  energyStarScore?: number;
  ghgEmissions?: number;
  latitude?: string;
  longitude?: string;
  createdAt?: string;
}

const w = window as any;
export const mode = (): Mode => (typeof w.claude?.use === 'function' ? 'claude' : 'firebase');

// ---------- Claude built-in database ----------
let claudeDb: any;
let claudeUser: any;
async function cdb() {
  if (claudeDb === undefined) claudeDb = await w.claude.use('db');
  return claudeDb;
}
async function cuser() {
  if (claudeUser === undefined) claudeUser = await w.claude.use('user');
  return claudeUser;
}
async function claudeId(): Promise<string | null> {
  const u = await cuser();
  if (!u) return null;
  try { return (await u.id()) || null; } catch { return null; }
}
async function profileRef() {
  const [db, id] = await Promise.all([cdb(), claudeId()]);
  if (!db || !id) throw new Error('Sign in to Claude to save your data.');
  return db.doc(`data/users/${id}/profile`);
}
async function portfolioCol() {
  return (await profileRef()).collection('portfolio');
}

// ---------- Firebase (own hosting) ----------
async function fb() {
  return import('../firebase');
}

// ---------- Session ----------
// On the hosted page the visitor's identity comes from their Claude account. "Sign out" there means
// signing out of Civic on this device: the flag hides the account until they choose to continue.
const OUT_KEY = 'civic:signedOut';
const signedOut = () => { try { return localStorage.getItem(OUT_KEY) === '1'; } catch { return false; } };
const setSignedOut = (v: boolean) => { try { v ? localStorage.setItem(OUT_KEY, '1') : localStorage.removeItem(OUT_KEY); } catch { /* storage unavailable */ } };
const listeners = new Set<(s: Session | null) => void>();
async function emit() { const s = await getSession().catch(() => null); listeners.forEach((cb) => cb(s)); }

/** The Claude account behind the page, even when signed out of Civic on this device. */
export async function claudeIdentity(): Promise<Session | null> {
  if (mode() !== 'claude') return null;
  const id = await claudeId();
  if (!id) return null;
  let name = '', email = '';
  try {
    const me = await (await cuser()).me();
    name = me?.name || '';
    email = me?.email || '';
  } catch {}
  return { id, name, email, provider: 'claude' };
}

export async function getSession(): Promise<Session | null> {
  if (mode() === 'claude') return signedOut() ? null : claudeIdentity();
  const { auth } = await fb();
  const u = auth.currentUser;
  return u ? { id: u.uid, name: u.displayName || '', email: u.email || '', provider: 'firebase' } : null;
}

export function onSession(cb: (s: Session | null) => void): () => void {
  let stop = () => {};
  let cancelled = false;
  if (mode() === 'claude') {
    const wrapped = (s: Session | null) => { if (!cancelled) cb(s); };
    listeners.add(wrapped);
    getSession().then(wrapped).catch(() => wrapped(null));
    stop = () => listeners.delete(wrapped);
  } else {
    fb().then(async ({ auth }) => {
      const { onAuthStateChanged } = await import('firebase/auth');
      if (cancelled) return;
      stop = onAuthStateChanged(auth, (u) =>
        cb(u ? { id: u.uid, name: u.displayName || '', email: u.email || '', provider: 'firebase' } : null),
      );
    }).catch(() => cb(null));
  }
  return () => { cancelled = true; stop(); };
}

/** Hosted page: continue as the Claude account again after signing out on this device. */
export async function signInClaude() {
  setSignedOut(false);
  await emit();
}

export async function signUpEmail(email: string, password: string, firstName: string, lastName: string) {
  const { auth } = await fb();
  const { createUserWithEmailAndPassword, updateProfile } = await import('firebase/auth');
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: `${firstName} ${lastName}`.trim() });
  await saveProfile({ firstName, lastName });
}

export async function signInEmail(email: string, password: string) {
  const { auth } = await fb();
  const { signInWithEmailAndPassword } = await import('firebase/auth');
  await signInWithEmailAndPassword(auth, email, password);
}

export async function signInGoogle() {
  const { auth, googleProvider } = await fb();
  const { signInWithPopup } = await import('firebase/auth');
  await signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  if (mode() === 'claude') { setSignedOut(true); await emit(); return; }
  const { auth } = await fb();
  const { signOut } = await import('firebase/auth');
  await signOut(auth);
}

// ---------- Profile ----------
export async function getProfile(): Promise<Profile | null> {
  if (mode() === 'claude') {
    const snap = await (await profileRef()).get();
    return snap.exists ? ({ ...(snap.data() as Profile) }) : null;
  }
  const { auth, db } = await fb();
  const { doc, getDoc } = await import('firebase/firestore');
  if (!auth.currentUser) return null;
  const snap = await getDoc(doc(db, 'users', auth.currentUser.uid));
  return snap.exists() ? (snap.data() as Profile) : null;
}

export async function saveProfile(p: Profile) {
  const body = { ...p, createdAt: p.createdAt || new Date().toISOString() };
  if (mode() === 'claude') {
    await (await profileRef()).set(body as Record<string, unknown>);
    return;
  }
  const { auth, db } = await fb();
  const { doc, setDoc } = await import('firebase/firestore');
  if (!auth.currentUser) throw new Error('Not signed in');
  await setDoc(doc(db, 'users', auth.currentUser.uid), { ...body, uid: auth.currentUser.uid, email: auth.currentUser.email }, { merge: true });
}

// ---------- Portfolio ----------
export async function listPortfolio(): Promise<PortfolioRecord[]> {
  if (mode() === 'claude') {
    const snap = await (await portfolioCol()).get();
    return snap.docs.map((d: any) => ({ ...(d.data() as PortfolioRecord), id: d.id }));
  }
  const { auth, db } = await fb();
  const { collection, query, where, getDocs } = await import('firebase/firestore');
  if (!auth.currentUser) return [];
  const qs = await getDocs(query(collection(db, 'portfolioBuildings'), where('uid', '==', auth.currentUser.uid)));
  return qs.docs.map((d) => {
    const x: any = d.data();
    return { ...x, id: d.id, createdAt: x.createdAt?.toDate ? x.createdAt.toDate().toISOString() : x.createdAt };
  });
}

export async function findPortfolio(buildingId: string): Promise<string | null> {
  if (mode() === 'claude') {
    const snap = await (await portfolioCol()).where('buildingId', '==', buildingId).limit(1).get();
    return snap.empty ? null : snap.docs[0].id;
  }
  const { auth, db } = await fb();
  const { collection, query, where, getDocs } = await import('firebase/firestore');
  if (!auth.currentUser) return null;
  const qs = await getDocs(query(collection(db, 'portfolioBuildings'), where('uid', '==', auth.currentUser.uid), where('buildingId', '==', buildingId)));
  return qs.empty ? null : qs.docs[0].id;
}

export async function addPortfolio(rec: PortfolioRecord): Promise<string> {
  const body: any = { ...rec, createdAt: new Date().toISOString() };
  delete body.id;
  if (mode() === 'claude') {
    const ref = await (await portfolioCol()).add(body);
    return ref.id;
  }
  const { auth, db } = await fb();
  const { collection, doc, setDoc } = await import('firebase/firestore');
  if (!auth.currentUser) throw new Error('Not signed in');
  const ref = doc(collection(db, 'portfolioBuildings'));
  await setDoc(ref, { ...body, uid: auth.currentUser.uid });
  return ref.id;
}

export async function updatePortfolio(id: string, patch: Partial<PortfolioRecord>) {
  if (mode() === 'claude') {
    await (await portfolioCol()).doc(id).update(patch as Record<string, unknown>);
    return;
  }
  const { db } = await fb();
  const { doc, updateDoc } = await import('firebase/firestore');
  await updateDoc(doc(db, 'portfolioBuildings', id), patch as any);
}

export async function deletePortfolio(id: string) {
  if (mode() === 'claude') {
    await (await portfolioCol()).doc(id).delete();
    return;
  }
  const { db } = await fb();
  const { doc, deleteDoc } = await import('firebase/firestore');
  await deleteDoc(doc(db, 'portfolioBuildings', id));
}


// ---------- Orders and agreements ----------
export interface RecordBase { id?: string; createdAt?: string; status: string; [k: string]: any }
export type Kind = 'orders' | 'agreements' | 'portfolios' | 'pipeline' | 'searches' | 'compliance';

export async function addRecord(kind: Kind, rec: RecordBase): Promise<string> {
  const body: any = { ...rec, createdAt: new Date().toISOString() };
  delete body.id;
  if (mode() === 'claude') {
    const ref = await (await profileRef()).collection(kind).add(body);
    return ref.id;
  }
  const { auth, db } = await fb();
  const { collection, doc, setDoc } = await import('firebase/firestore');
  if (!auth.currentUser) throw new Error('Not signed in');
  const ref = doc(collection(db, kind));
  await setDoc(ref, { ...body, uid: auth.currentUser.uid });
  return ref.id;
}

export async function listRecords(kind: Kind): Promise<RecordBase[]> {
  if (mode() === 'claude') {
    const snap = await (await profileRef()).collection(kind).get();
    return snap.docs.map((d: any) => ({ ...(d.data() as RecordBase), id: d.id })).sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }
  const { auth, db } = await fb();
  const { collection, query, where, getDocs } = await import('firebase/firestore');
  if (!auth.currentUser) return [];
  const qs = await getDocs(query(collection(db, kind), where('uid', '==', auth.currentUser.uid)));
  return qs.docs.map((d) => ({ ...(d.data() as RecordBase), id: d.id })).sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function updateRecord(kind: Kind, id: string, patch: Record<string, unknown>) {
  const body = { ...patch, updatedAt: new Date().toISOString() };
  if (mode() === 'claude') { await (await profileRef()).collection(kind).doc(id).update(body); return; }
  const { db } = await fb();
  const { doc, updateDoc } = await import('firebase/firestore');
  await updateDoc(doc(db, kind, id), body as any);
}

export async function deleteRecord(kind: Kind, id: string) {
  if (mode() === 'claude') { await (await profileRef()).collection(kind).doc(id).delete(); return; }
  const { db } = await fb();
  const { doc, deleteDoc } = await import('firebase/firestore');
  await deleteDoc(doc(db, kind, id));
}


// ---------- Teams (Team plan): shared portfolios, tasks, branding and an audit log ----------
// civic-energy.com (Firebase): one `teams` doc per firm, rows in `teamRecords`; firestore.rules lets
// only members read or write them, and a person invited by email joins the first time they sign in.
// Claude-hosted page: the team lives in the signed-in person's private space, so it is a one-person
// workspace there (roster, assignments, branding and log), not shared editing.
export interface Branding { firm: string; color: string; logo?: string; contact?: string }
export interface TeamMember { email: string; uid?: string; name?: string; role: 'owner' | 'member' }
export interface Team { id: string; name: string; ownerId: string; members: string[]; memberEmails: string[]; people: TeamMember[]; branding?: Branding; createdAt?: string }
export type TeamKind = 'portfolios' | 'tasks' | 'audit';
export const TEAM_LIMIT = 5;

const lower = (e: string) => (e || '').trim().toLowerCase();

async function claudeTeamDoc() {
  const [db, id] = await Promise.all([cdb(), claudeId()]);
  if (!db || !id) throw new Error('Sign in to use a team workspace.');
  return { db, id, ref: db.doc(`data/users/${id}/team`) };
}

export async function getMyTeam(): Promise<Team | null> {
  const s = await getSession();
  if (!s) return null;
  if (mode() === 'claude') {
    const { ref } = await claudeTeamDoc();
    const snap = await ref.get();
    return snap.exists ? ({ ...(snap.data() as Team), id: 'mine' }) : null;
  }
  const { db } = await fb();
  const { collection, query, where, getDocs, doc, updateDoc } = await import('firebase/firestore');
  let qs = await getDocs(query(collection(db, 'teams'), where('members', 'array-contains', s.id)));
  if (qs.empty && s.email) {
    qs = await getDocs(query(collection(db, 'teams'), where('memberEmails', 'array-contains', lower(s.email))));
    if (!qs.empty) {
      // First sign-in after an invite: join the team.
      const d = qs.docs[0], t = d.data() as Team;
      const people = (t.people || []).map((p) => (lower(p.email) === lower(s.email) ? { ...p, uid: s.id, name: s.name || p.name || '' } : p));
      await updateDoc(doc(db, 'teams', d.id), { members: [...t.members, s.id], people });
      await teamLog(d.id, 'Joined the team');
      return { ...t, id: d.id, members: [...t.members, s.id], people };
    }
  }
  if (qs.empty) return null;
  const d = qs.docs[0];
  return { ...(d.data() as Team), id: d.id };
}

export async function createTeam(name: string): Promise<Team> {
  const s = await getSession();
  if (!s) throw new Error('Sign in first.');
  const team: Omit<Team, 'id'> = { name: name.trim() || 'My team', ownerId: s.id, members: [s.id], memberEmails: [lower(s.email)].filter(Boolean), people: [{ email: s.email, uid: s.id, name: s.name, role: 'owner' }], createdAt: new Date().toISOString() };
  if (mode() === 'claude') {
    const { ref } = await claudeTeamDoc();
    await ref.set(team);
    await teamLog('mine', `Created the team "${team.name}"`);
    return { ...team, id: 'mine' };
  }
  const { db } = await fb();
  const { collection, addDoc } = await import('firebase/firestore');
  const ref = await addDoc(collection(db, 'teams'), team);
  await teamLog(ref.id, `Created the team "${team.name}"`);
  return { ...team, id: ref.id };
}

export async function saveTeam(team: Team, patch: Partial<Team>, logText?: string): Promise<Team> {
  const next = { ...team, ...patch };
  const body: any = { ...patch };
  if (mode() === 'claude') {
    const { ref } = await claudeTeamDoc();
    const { id: _drop, ...rest } = next as any;
    await ref.set(rest);
  } else {
    const { db } = await fb();
    const { doc, updateDoc } = await import('firebase/firestore');
    await updateDoc(doc(db, 'teams', team.id), body);
  }
  if (logText) await teamLog(team.id, logText);
  return next;
}

export async function inviteToTeam(team: Team, email: string): Promise<Team> {
  const e = lower(email);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Error('Enter a valid email address.');
  if (team.memberEmails.includes(e)) throw new Error('Already on the team.');
  if (team.people.length >= TEAM_LIMIT) throw new Error(`The Team plan covers up to ${TEAM_LIMIT} people.`);
  return saveTeam(team, { memberEmails: [...team.memberEmails, e], people: [...team.people, { email: e, role: 'member' }] }, `Invited ${e}`);
}

export async function removeFromTeam(team: Team, email: string): Promise<Team> {
  const e = lower(email);
  const p = team.people.find((x) => lower(x.email) === e);
  if (!p || p.role === 'owner') throw new Error('The team owner cannot be removed.');
  return saveTeam(team, { memberEmails: team.memberEmails.filter((x) => x !== e), members: team.members.filter((u) => u !== p.uid), people: team.people.filter((x) => lower(x.email) !== e) }, `Removed ${e}`);
}

async function claudeTeamCol(kind: TeamKind) {
  const { ref } = await claudeTeamDoc();
  return ref.collection(kind);
}

export async function teamAdd(teamId: string, kind: TeamKind, rec: Record<string, any>): Promise<string> {
  const s = await getSession();
  const body = { ...rec, by: s?.email || s?.name || '', createdAt: new Date().toISOString() };
  if (mode() === 'claude') return (await (await claudeTeamCol(kind)).add(body)).id;
  const { db } = await fb();
  const { collection, addDoc } = await import('firebase/firestore');
  return (await addDoc(collection(db, 'teamRecords'), { ...body, teamId, kind })).id;
}

export async function teamList(teamId: string, kind: TeamKind): Promise<RecordBase[]> {
  let rows: RecordBase[];
  if (mode() === 'claude') {
    const snap = await (await claudeTeamCol(kind)).get();
    rows = snap.docs.map((d: any) => ({ ...(d.data() as RecordBase), id: d.id }));
  } else {
    const { db } = await fb();
    const { collection, query, where, getDocs } = await import('firebase/firestore');
    const qs = await getDocs(query(collection(db, 'teamRecords'), where('teamId', '==', teamId), where('kind', '==', kind)));
    rows = qs.docs.map((d) => ({ ...(d.data() as RecordBase), id: d.id }));
  }
  return rows.sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function teamUpdate(teamId: string, kind: TeamKind, id: string, patch: Record<string, any>) {
  const body = { ...patch, updatedAt: new Date().toISOString() };
  if (mode() === 'claude') { await (await claudeTeamCol(kind)).doc(id).update(body); return; }
  const { db } = await fb();
  const { doc, updateDoc } = await import('firebase/firestore');
  await updateDoc(doc(db, 'teamRecords', id), body);
}

export async function teamDelete(teamId: string, kind: TeamKind, id: string) {
  if (mode() === 'claude') { await (await claudeTeamCol(kind)).doc(id).delete(); return; }
  const { db } = await fb();
  const { doc, deleteDoc } = await import('firebase/firestore');
  await deleteDoc(doc(db, 'teamRecords', id));
}

/** Audit log: who did what, and when. */
export async function teamLog(teamId: string, action: string) {
  try { await teamAdd(teamId, 'audit', { action, status: 'logged' }); } catch { /* the log never blocks the action */ }
}

/** True when the database refused a write (for example rules not yet deployed on own hosting). */
export const isPermissionError = (err: any) => /permission|insufficient/i.test(String(err?.code || err?.message || err));
/** A reference for an order or signature that could not be saved, so it can still go out by email. */
export const offlineRef = () => 'WEB' + Date.now().toString(36).toUpperCase();
