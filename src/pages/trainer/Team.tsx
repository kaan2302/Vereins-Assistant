import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useMembership, useSession } from '../../lib/session';
import type { Group, Member } from '../../lib/types';
import { Icon, Loading } from '../../components/ui';
import { Leaderboard } from '../../components/Leaderboard';

export default function TeamPage() {
  const m = useMembership();
  const { refresh } = useSession();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [code, setCode] = useState(m.teams.invite_code);
  const [copied, setCopied] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [mem, g] = await Promise.all([
      supabase.from('members').select('*').eq('team_id', m.team_id).order('role', { ascending: false }).order('display_name'),
      supabase.from('groups').select('*, group_members(member_id)').eq('team_id', m.team_id).order('name')
    ]);
    setMembers((mem.data as Member[]) ?? []);
    setGroups((g.data as Group[]) ?? []);
  }, [m.team_id]);
  useEffect(() => { load(); }, [load]);

  async function copy() {
    const text = `Tritt unserem Team in der Vereins-Assistant-App bei: ${window.location.origin} – Code: ${code}`;
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  }
  async function rotate() {
    if (!window.confirm('Neuen Code erzeugen? Der alte Code funktioniert danach nicht mehr.')) return;
    const { data } = await supabase.rpc('rotate_invite_code', { p_team: m.team_id });
    if (data) { setCode(data as string); refresh(); }
  }
  async function removeMember(x: Member) {
    if (!window.confirm(`${x.display_name} aus dem Team entfernen?`)) return;
    await supabase.from('members').delete().eq('id', x.id);
    load();
  }
  async function addGroup(e: FormEvent) {
    e.preventDefault();
    const { data } = await supabase.from('groups').insert({ team_id: m.team_id, name: groupName.trim() }).select().single();
    setGroupName('');
    if (data) setOpenGroup(data.id);
    load();
  }
  async function deleteGroup(g: Group) {
    if (!window.confirm(`Gruppe «${g.name}» löschen?`)) return;
    await supabase.from('groups').delete().eq('id', g.id);
    load();
  }
  async function toggle(g: Group, memberId: string, on: boolean) {
    if (on) await supabase.from('group_members').delete().eq('group_id', g.id).eq('member_id', memberId);
    else await supabase.from('group_members').insert({ group_id: g.id, member_id: memberId });
    load();
  }

  if (!members) return <Loading />;
  const players = members.filter((x) => x.role === 'player');

  return (
    <>
      <header className="stack" style={{ gap: 6 }}>
        <h1 className="page-title">Team</h1>
        <span className="sub">{m.teams.club_name} · {m.teams.team_name} · {players.length} Spieler</span>
      </header>

      <div className="cols">
        <div className="col-main stack" style={{ gap: 24 }}>
          <section className="stack" style={{ gap: 8 }}>
            <span className="label">Mitglieder</span>
            <div className="list">
              {members.map((x) => (
                <div key={x.id} className="list-row">
                  <div className="grow">
                    <div className="title">{x.display_name}</div>
                    <div className="meta">{x.role === 'trainer' ? 'Trainer' : x.position || 'Spieler'}</div>
                  </div>
                  {x.role === 'player' ? <button className="icon-btn" aria-label={`${x.display_name} entfernen`} onClick={() => removeMember(x)}><Icon name="trash" size={16} /></button> : <span className="pill ink">Trainer</span>}
                </div>
              ))}
            </div>
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <span className="label">Gruppen</span>
            <form className="row" onSubmit={addGroup}>
              <input className="input" required value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="z.B. Verteidiger, Rückkehrer" aria-label="Neue Gruppe" />
              <button className="btn btn-secondary">Anlegen</button>
            </form>
            {groups.length ? (
              <div className="list">
                {groups.map((g) => {
                  const ids = (g.group_members ?? []).map((x) => x.member_id);
                  const isOpen = openGroup === g.id;
                  return (
                    <div key={g.id} style={{ borderBottom: '1px solid var(--sep)' }}>
                      <div className="list-row" style={{ borderBottom: 0 }}>
                        <button className="grow" style={{ border: 0, background: 'transparent', textAlign: 'left', padding: 0 }} aria-expanded={isOpen}
                          onClick={() => setOpenGroup(isOpen ? null : g.id)}>
                          <div className="title">{g.name}</div>
                          <div className="meta">{ids.length} Spieler · {isOpen ? 'zuklappen' : 'bearbeiten'}</div>
                        </button>
                        <button className="icon-btn" aria-label={`Gruppe ${g.name} löschen`} onClick={() => deleteGroup(g)}><Icon name="trash" size={16} /></button>
                      </div>
                      {isOpen ? (
                        <div className="row wrap" style={{ gap: 8, padding: '0 16px 16px' }}>
                          {players.length === 0 ? <span className="small muted">Noch keine Spieler im Team.</span> : players.map((p) => {
                            const on = ids.includes(p.id);
                            return (
                              <button key={p.id} className="pill" aria-pressed={on} onClick={() => toggle(g, p.id, on)}
                                style={{ border: 0, height: 34, padding: '0 12px', fontSize: 13, background: on ? 'var(--accent)' : 'var(--fill)', color: on ? 'var(--on-accent)' : 'var(--text)' }}>
                                {p.display_name}
                              </button>);
                          })}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </section>
        </div>

        <aside className="col-side stack" style={{ gap: 20 }}>
          <section className="card pad stack" style={{ gap: 14 }}>
            <h2 style={{ fontSize: 17 }}>Spieler einladen</h2>
            <span className="small muted">Spieler öffnen die App, melden sich mit ihrer E-Mail an und geben diesen Code ein.</span>
            <div className="code" aria-label="Einladungscode">{code}</div>
            <button className="btn btn-primary btn-block" onClick={copy}><Icon name="copy" size={16} />{copied ? 'Kopiert' : 'Einladung kopieren'}</button>
            <button className="btn btn-secondary" onClick={rotate}>Neuen Code erzeugen</button>
          </section>
          <Leaderboard teamId={m.team_id} limit={10} title="Fleissigste Spieler" />
        </aside>
      </div>
    </>
  );
}
