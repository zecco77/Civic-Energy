import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppHeader, Panel, SmallBtn, Tag, inputCls, useSession, Toast } from './ui';
import { BrandSelect } from '../Select';
import {
  Team, Branding, getMyTeam, createTeam, inviteToTeam, removeFromTeam, saveTeam, teamAdd, teamList, teamUpdate, teamDelete, teamLog,
  listRecords, RecordBase, mode, TEAM_LIMIT,
} from '../../lib/backend';
import { loadBuildings, Building } from '../../lib/intel';
import { INK, ACCENT, SAGE } from '../brand';

/* Team plan workspace: the roster, shared portfolios, a shared task board with assignees,
   firm branding for reports, and an audit log of who did what. */

const STAGES = ['To do', 'Contacted', 'Meeting', 'Proposal', 'Done'];
const when = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');

export function TeamPage() {
  const session = useSession();
  const [team, setTeam] = useState<Team | null | undefined>(undefined);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [name, setName] = useState('');
  const reload = () => getMyTeam().then(setTeam).catch((e) => { setErr(String(e?.message || e)); setTeam(null); });
  useEffect(() => { if (session) reload(); else if (session === null) setTeam(null); }, [session]);

  if (session === undefined || (session && team === undefined)) return <div className="max-w-[1400px] mx-auto px-8 pt-28 text-primary/60">Loading your team…</div>;
  if (!session) return (
    <div>
      <AppHeader eyebrow="Team workspace" title="Work your buildings as a team" lead="Shared portfolios, a task board with assignees, branded reports and an audit log." />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-10"><Panel><p>Sign in to create or join a team.</p><div className="flex gap-2 mt-4"><SmallBtn to="/login" primary>Log in</SmallBtn><SmallBtn to="/signup">Create free account</SmallBtn></div></Panel></div>
    </div>
  );

  if (!team) return (
    <div>
      <AppHeader eyebrow="Team workspace" title="Create your team" lead={`One workspace for up to ${TEAM_LIMIT} people: shared portfolios, tasks you can assign, your firm's branding on every report, and a log of who did what.`} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-10 grid lg:grid-cols-[1fr_1fr] gap-6">
        <Panel title="Name your team">
          <form onSubmit={async (e) => { e.preventDefault(); try { setTeam(await createTeam(name)); setMsg('Team created'); } catch (x: any) { setErr(x.message); } }} className="flex flex-wrap gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Lakeside Energy Partners" className={`${inputCls} flex-1 min-w-[220px]`} required />
            <button className="h-10 px-5 rounded-full text-white text-sm" style={{ background: INK }}>Create team</button>
          </form>
          {err && <p className="text-sm text-red-700 mt-3">{err}</p>}
          <p className="text-xs text-primary/50 mt-4">Invited by someone else? Sign in with the email they invited and the team appears here.</p>
        </Panel>
        <Panel title="What the team gets">
          <ul className="space-y-2 text-sm text-primary/75">
            {['Shared portfolios everyone on the team can open and report on', 'A task board: assign each building or follow-up to a teammate', "Your firm's name, logo and color on data sheets and portfolio reports", 'An audit log of every change, with who made it and when'].map((t) => <li key={t} className="flex gap-2"><span className="w-1.5 h-1.5 rounded-full mt-2 shrink-0" style={{ background: ACCENT }} />{t}</li>)}
          </ul>
        </Panel>
      </div>
      <Toast msg={msg} onClose={() => setMsg(null)} />
    </div>
  );

  return <Workspace team={team} setTeam={setTeam} session={session} setMsg={setMsg} msg={msg} />;
}

function Workspace({ team, setTeam, session, setMsg, msg }: { team: Team; setTeam: (t: Team) => void; session: any; setMsg: (m: string | null) => void; msg: string | null }) {
  const isOwner = team.ownerId === session.id;
  const [tab, setTab] = useState<'board' | 'portfolios' | 'people' | 'branding' | 'log'>('board');
  const [tasks, setTasks] = useState<RecordBase[]>([]);
  const [ports, setPorts] = useState<RecordBase[]>([]);
  const [log, setLog] = useState<RecordBase[]>([]);
  const [mine, setMine] = useState<RecordBase[]>([]);
  const [all, setAll] = useState<Building[]>([]);
  const refresh = () => Promise.all([teamList(team.id, 'tasks').then(setTasks), teamList(team.id, 'portfolios').then(setPorts), teamList(team.id, 'audit').then(setLog)]).catch(() => {});
  useEffect(() => { refresh(); listRecords('portfolios').then(setMine).catch(() => {}); loadBuildings().then(setAll); }, [team.id]);
  const people = team.people || [];
  const label = (email?: string) => { const p = people.find((x) => x.email.toLowerCase() === (email || '').toLowerCase()); return p ? (p.name || p.email) : email || 'Unassigned'; };

  const TABS: [typeof tab, string, number?][] = [['board', 'Task board', tasks.filter((t) => t.status !== 'Done').length], ['portfolios', 'Shared portfolios', ports.length], ['people', 'People', people.length], ['branding', 'Branding'], ['log', 'Audit log', log.length]];
  return (
    <div>
      <AppHeader eyebrow="Team workspace" title={team.name} lead={<>{people.length} of {TEAM_LIMIT} seats · {isOwner ? 'you own this team' : 'member'}{mode() === 'claude' && ' · on this Claude-hosted page the team is private to your account; shared editing works on civic-energy.com'}</>} right={<SmallBtn to="/portfolios">My portfolios</SmallBtn>} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-8">
        <div className="flex flex-wrap gap-2 mb-6">
          {TABS.map(([k, l, n]) => <button key={k} onClick={() => setTab(k)} className={`h-9 px-4 rounded-full text-sm ${tab === k ? 'text-white' : 'bg-white border border-primary/15'}`} style={tab === k ? { background: INK } : {}}>{l}{n !== undefined && <span className="opacity-60 ml-1.5">{n}</span>}</button>)}
        </div>
        {tab === 'board' && <Board team={team} tasks={tasks} people={people} label={label} all={all} me={session.email} refresh={refresh} setMsg={setMsg} />}
        {tab === 'portfolios' && <SharedPortfolios team={team} ports={ports} mine={mine} refresh={refresh} setMsg={setMsg} />}
        {tab === 'people' && <People team={team} setTeam={setTeam} isOwner={isOwner} setMsg={setMsg} refresh={refresh} />}
        {tab === 'branding' && <BrandingForm team={team} setTeam={setTeam} setMsg={setMsg} refresh={refresh} />}
        {tab === 'log' && (
          <Panel title="Audit log" note="Every change to the team, newest first. Entries cannot be edited.">
            {log.length === 0 ? <p className="text-sm text-primary/55">Nothing logged yet.</p> : (
              <ul className="divide-y divide-primary/10 text-sm">{log.map((r) => <li key={r.id} className="py-2.5 flex flex-wrap justify-between gap-2"><span>{r.action}</span><span className="text-primary/50">{label(r.by)} · {when(r.createdAt)}</span></li>)}</ul>
            )}
          </Panel>
        )}
      </div>
      <Toast msg={msg} onClose={() => setMsg(null)} />
    </div>
  );
}

function Board({ team, tasks, people, label, all, me, refresh, setMsg }: { team: Team; tasks: RecordBase[]; people: Team['people']; label: (e?: string) => string; all: Building[]; me: string; refresh: () => void; setMsg: (m: string) => void }) {
  const [f, setF] = useState({ title: '', building: '', assignee: me || '', due: '' });
  const [only, setOnly] = useState(false);
  const shown = only ? tasks.filter((t) => (t.assignee || '').toLowerCase() === (me || '').toLowerCase()) : tasks;
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const b = all.find((x) => x.name === f.building);
    await teamAdd(team.id, 'tasks', { title: f.title, building: f.building, buildingId: b?.id || '', assignee: f.assignee, due: f.due, status: 'To do' });
    await teamLog(team.id, `Added task "${f.title}"${f.assignee ? ` for ${label(f.assignee)}` : ''}`);
    setF({ ...f, title: '', building: '', due: '' }); setMsg('Task added'); refresh();
  };
  const move = async (t: RecordBase, status: string) => { await teamUpdate(team.id, 'tasks', t.id!, { status }); await teamLog(team.id, `Moved "${t.title}" to ${status}`); refresh(); };
  const assign = async (t: RecordBase, assignee: string) => { await teamUpdate(team.id, 'tasks', t.id!, { assignee }); await teamLog(team.id, `Assigned "${t.title}" to ${label(assignee)}`); refresh(); };
  const remove = async (t: RecordBase) => { await teamDelete(team.id, 'tasks', t.id!); await teamLog(team.id, `Deleted task "${t.title}"`); refresh(); };
  const notify = (t: RecordBase) => `mailto:${encodeURIComponent(t.assignee || '')}?subject=${encodeURIComponent(`Civic task: ${t.title}`)}&body=${encodeURIComponent(`You have a task on the ${team.name} board in Civic Energy.\n\nTask: ${t.title}\nBuilding: ${t.building || 'n/a'}\nDue: ${t.due || 'not set'}\n\nOpen it at ${location.origin}${location.pathname}#/workspace`)}`;
  return (
    <div className="space-y-6">
      <Panel title="Add a task">
        <form onSubmit={add} className="grid md:grid-cols-[2fr_2fr_1.3fr_1fr_auto] gap-2">
          <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Call the chief engineer" className={inputCls} required />
          <input list="team-buildings" value={f.building} onChange={(e) => setF({ ...f, building: e.target.value })} placeholder="Building (optional)" className={inputCls} />
          <datalist id="team-buildings">{all.slice(0, 4000).map((b) => <option key={b.id} value={b.name} />)}</datalist>
          <BrandSelect value={f.assignee} onChange={(e: any) => setF({ ...f, assignee: e.target.value })} className={inputCls}>
            <option value="">Unassigned</option>
            {people.map((p) => <option key={p.email} value={p.email}>{p.name || p.email}</option>)}
          </BrandSelect>
          <input type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} className={inputCls} />
          <button className="h-10 px-5 rounded-full text-white text-sm" style={{ background: INK }}>Add</button>
        </form>
      </Panel>
      <label className="flex items-center gap-2 text-sm text-primary/70"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Only tasks assigned to me</label>
      <div className="grid md:grid-cols-5 gap-3">
        {STAGES.map((st) => (
          <div key={st} className="rounded-2xl p-3 min-h-[160px]" style={{ background: st === 'Done' ? '#EEF2E8' : 'rgba(255,255,255,0.6)', border: '1px solid rgba(8,46,41,0.08)' }}>
            <p className="font-geist-mono text-[10px] uppercase tracking-[0.16em] text-primary/50 mb-2">{st} · {shown.filter((t) => (t.status || 'To do') === st).length}</p>
            <div className="space-y-2">
              {shown.filter((t) => (t.status || 'To do') === st).map((t) => (
                <div key={t.id} className="rounded-xl bg-white border border-primary/10 p-3 text-sm">
                  <p className="font-medium leading-snug">{t.title}</p>
                  {t.building && <p className="text-xs text-primary/55 mt-0.5">{t.buildingId ? <Link to={`/building/${t.buildingId}`} className="underline">{t.building}</Link> : t.building}</p>}
                  <div className="flex items-center gap-1.5 mt-2 text-xs text-primary/60"><span className="w-5 h-5 rounded-full grid place-items-center text-[10px]" style={{ background: SAGE }}>{label(t.assignee).slice(0, 1).toUpperCase()}</span>{label(t.assignee)}{t.due && <span className="ml-auto">{t.due}</span>}</div>
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    <BrandSelect value={t.status || 'To do'} onChange={(e: any) => move(t, e.target.value)} className="h-7 rounded-lg border border-primary/15 bg-white px-2 text-xs">{STAGES.map((s) => <option key={s}>{s}</option>)}</BrandSelect>
                    <BrandSelect value={t.assignee || ''} onChange={(e: any) => assign(t, e.target.value)} className="h-7 rounded-lg border border-primary/15 bg-white px-2 text-xs"><option value="">Unassigned</option>{people.map((p) => <option key={p.email} value={p.email}>{p.name || p.email}</option>)}</BrandSelect>
                  </div>
                  <div className="flex gap-3 mt-2 text-xs">{t.assignee && <a href={notify(t)} className="underline text-primary/60">Email assignee</a>}<button onClick={() => remove(t)} className="underline text-primary/45">Delete</button></div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SharedPortfolios({ team, ports, mine, refresh, setMsg }: { team: Team; ports: RecordBase[]; mine: RecordBase[]; refresh: () => void; setMsg: (m: string) => void }) {
  const [pick, setPick] = useState('');
  const share = async () => {
    const p = mine.find((x) => x.id === pick); if (!p) return;
    await teamAdd(team.id, 'portfolios', { name: p.name, buildingIds: p.buildingIds || [], status: 'active' });
    await teamLog(team.id, `Shared the portfolio "${p.name}" (${(p.buildingIds || []).length} buildings)`);
    setPick(''); setMsg('Portfolio shared with the team'); refresh();
  };
  const remove = async (p: RecordBase) => { await teamDelete(team.id, 'portfolios', p.id!); await teamLog(team.id, `Removed the shared portfolio "${p.name}"`); refresh(); };
  return (
    <div className="space-y-6">
      <Panel title="Share one of your portfolios" note="Everyone on the team can open it and print the branded report.">
        {mine.length === 0 ? <p className="text-sm text-primary/60">You have no portfolios yet. <Link to="/explorer" className="underline">Build one in the explorer</Link>.</p> : (
          <div className="flex flex-wrap gap-2">
            <BrandSelect value={pick} onChange={(e: any) => setPick(e.target.value)} className={`${inputCls} min-w-[240px]`}><option value="">Choose a portfolio</option>{mine.map((p) => <option key={p.id} value={p.id}>{p.name} ({(p.buildingIds || []).length})</option>)}</BrandSelect>
            <button disabled={!pick} onClick={share} className="h-10 px-5 rounded-full text-white text-sm disabled:opacity-40" style={{ background: INK }}>Share with team</button>
          </div>
        )}
      </Panel>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {ports.map((p) => (
          <div key={p.id} className="rounded-2xl bg-white border border-primary/10 p-5">
            <p className="font-geist text-xl">{p.name}</p>
            <p className="text-sm text-primary/55 mt-1">{(p.buildingIds || []).length} buildings · shared by {p.by || 'a teammate'}</p>
            <div className="flex flex-wrap gap-2 mt-4"><SmallBtn to={`/report/portfolio/team-${p.id}`} primary>Branded report</SmallBtn><SmallBtn onClick={() => remove(p)}>Remove</SmallBtn></div>
          </div>
        ))}
        {ports.length === 0 && <p className="text-sm text-primary/55">No shared portfolios yet.</p>}
      </div>
    </div>
  );
}

function People({ team, setTeam, isOwner, setMsg, refresh }: { team: Team; setTeam: (t: Team) => void; isOwner: boolean; setMsg: (m: string) => void; refresh: () => void }) {
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const invite = async (e: React.FormEvent) => { e.preventDefault(); setErr(''); try { setTeam(await inviteToTeam(team, email)); setEmail(''); setMsg('Invite added'); refresh(); } catch (x: any) { setErr(x.message); } };
  const mail = (to: string) => `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(`Join ${team.name} on Civic Energy`)}&body=${encodeURIComponent(`I added you to our team workspace on Civic Energy.\n\nSign in with this email (${to}) at ${location.origin}${location.pathname}#/login and open Team workspace. You will join automatically.`)}`;
  return (
    <div className="grid lg:grid-cols-[1.3fr_1fr] gap-6">
      <Panel title={`People · ${team.people.length} of ${TEAM_LIMIT}`}>
        <ul className="divide-y divide-primary/10">
          {team.people.map((p) => (
            <li key={p.email} className="py-3 flex flex-wrap items-center gap-3 text-sm">
              <span className="w-8 h-8 rounded-full grid place-items-center font-medium" style={{ background: SAGE }}>{(p.name || p.email).slice(0, 1).toUpperCase()}</span>
              <span className="flex-1 min-w-0"><span className="block truncate">{p.name || p.email}</span><span className="block text-xs text-primary/50 truncate">{p.email}</span></span>
              {p.role === 'owner' ? <Tag tone="public">Owner</Tag> : p.uid ? <Tag tone="private">Joined</Tag> : <Tag tone="modeled">Invited</Tag>}
              {!p.uid && <a href={mail(p.email)} className="text-xs underline text-primary/60">Send invite email</a>}
              {isOwner && p.role !== 'owner' && <button onClick={async () => { setTeam(await removeFromTeam(team, p.email)); refresh(); }} className="text-xs underline text-primary/45">Remove</button>}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Invite a teammate" note="They join the first time they sign in with this email.">
        <form onSubmit={invite} className="flex flex-wrap gap-2">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@yourfirm.com" className={`${inputCls} flex-1 min-w-[200px]`} required />
          <button disabled={team.people.length >= TEAM_LIMIT} className="h-10 px-5 rounded-full text-white text-sm disabled:opacity-40" style={{ background: INK }}>Invite</button>
        </form>
        {err && <p className="text-sm text-red-700 mt-2">{err}</p>}
      </Panel>
    </div>
  );
}

function BrandingForm({ team, setTeam, setMsg, refresh }: { team: Team; setTeam: (t: Team) => void; setMsg: (m: string) => void; refresh: () => void }) {
  const [b, setB] = useState<Branding>(team.branding || { firm: team.name, color: INK, contact: '' });
  const [err, setErr] = useState('');
  const onLogo = (file?: File) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|svg\+xml|webp)$/.test(file.type)) { setErr('Use a PNG, JPG, SVG or WebP file.'); return; }
    if (file.size > 150_000) { setErr('Keep the logo under 150 KB.'); return; }
    const r = new FileReader(); r.onload = () => { setErr(''); setB({ ...b, logo: String(r.result) }); }; r.readAsDataURL(file);
  };
  const save = async () => { setTeam(await saveTeam(team, { branding: b }, 'Updated report branding')); setMsg('Branding saved'); refresh(); };
  const preview = useMemo(() => b, [b]);
  return (
    <div className="grid lg:grid-cols-[1fr_1fr] gap-6">
      <Panel title="Your firm on every report" note="Applies to data sheets and portfolio reports printed by anyone on the team.">
        <div className="space-y-3">
          <label className="block text-sm">Firm name<input value={b.firm} onChange={(e) => setB({ ...b, firm: e.target.value })} className={`${inputCls} w-full mt-1`} /></label>
          <label className="block text-sm">Contact line<input value={b.contact || ''} onChange={(e) => setB({ ...b, contact: e.target.value })} placeholder="e.g. Priya Shah · priya@firm.com · (312) 555-0100" className={`${inputCls} w-full mt-1`} /></label>
          <label className="block text-sm">Accent color<div className="flex items-center gap-2 mt-1"><input type="color" value={b.color} onChange={(e) => setB({ ...b, color: e.target.value })} className="h-10 w-14 rounded-lg border border-primary/15" /><span className="text-primary/60">{b.color}</span></div></label>
          <label className="block text-sm">Logo (PNG, JPG, SVG, under 150 KB)<input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" onChange={(e) => onLogo(e.target.files?.[0])} className="block mt-1 text-sm" /></label>
          {b.logo && <button onClick={() => setB({ ...b, logo: undefined })} className="text-xs underline text-primary/55">Remove logo</button>}
          {err && <p className="text-sm text-red-700">{err}</p>}
          <button onClick={save} className="h-10 px-5 rounded-full text-white text-sm" style={{ background: INK }}>Save branding</button>
        </div>
      </Panel>
      <Panel title="Preview">
        <div className="rounded-xl bg-white border border-primary/10 p-6">
          <div className="flex items-start justify-between gap-4">
            {preview.logo ? <img src={preview.logo} alt={preview.firm} className="h-10 w-auto max-w-[180px] object-contain" /> : <p className="font-geist text-xl" style={{ color: preview.color }}>{preview.firm || 'Your firm'}</p>}
            <p className="font-geist-mono text-[10px] uppercase tracking-[0.18em] text-primary/50 text-right">Portfolio intelligence report</p>
          </div>
          <div className="h-1 rounded-full mt-6" style={{ background: preview.color }} />
          <p className="font-geist text-2xl mt-5">Loop office portfolio</p>
          <p className="text-xs text-primary/55 mt-6">Prepared by {preview.firm || 'your firm'}{preview.contact ? ` · ${preview.contact}` : ''}. Data and analysis by Civic Energy.</p>
        </div>
      </Panel>
    </div>
  );
}

export default TeamPage;
