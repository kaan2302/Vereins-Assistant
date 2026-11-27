import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase, errorText } from '../../lib/supabase';
import { useMembership } from '../../lib/session';
import { WEEKDAYS, type Assignment, type Completion, type Group, type Member, type Program } from '../../lib/types';
import { addDays, fmtShortDate, isoDate, lastOccurrence, targetMemberIds } from '../../lib/dates';
import { Icon, Loading } from '../../components/ui';

interface ProgramRow extends Program { program_items: { id: string }[] }

export default function Assign() {
  const m = useMembership();
  const [params] = useSearchParams();
  const [programs, setPrograms] = useState<ProgramRow[] | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [players, setPlayers] = useState<Member[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [completions, setCompletions] = useState<Completion[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [programId, setProgramId] = useState(params.get('program') ?? '');
  const [target, setTarget] = useState<'team' | 'group' | 'players'>('team');
  const [groupId, setGroupId] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [days, setDays] = useState<number[]>([2, 4]);
  const [place, setPlace] = useState<'field' | 'home'>('field');
  const [start, setStart] = useState(isoDate(new Date()));
  const [end, setEnd] = useState('');
  const [remind, setRemind] = useState(true);

  const load = useCallback(async () => {
    const since = isoDate(addDays(new Date(), -14));
    const [p, g, mem, a] = await Promise.all([
      supabase.from('programs').select('*, program_items(id)').eq('team_id', m.team_id).order('name'),
      supabase.from('groups').select('*, group_members(member_id)').eq('team_id', m.team_id).order('name'),
      supabase.from('members').select('*').eq('team_id', m.team_id).eq('role', 'player').order('display_name'),
      supabase.from('assignments').select('*').eq('team_id', m.team_id).order('created_at', { ascending: false })
    ]);
    const as = (a.data as Assignment[]) ?? [];
    setPrograms((p.data as ProgramRow[]) ?? []);
    setGroups((g.data as Group[]) ?? []);
    setPlayers((mem.data as Member[]) ?? []);
    setAssignments(as);
    if (as.length) {
      const c = await supabase.from('completions').select('*').in('assignment_id', as.map((x) => x.id)).gte('day', since);
      setCompletions((c.data as Completion[]) ?? []);
    } else setCompletions([]);
  }, [m.team_id]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!programId && programs?.length) setProgramId(programs[0].id);
  }, [programs, programId]);

  const playerIds = players.map((p) => p.id);
  const prog = programs?.find((p) => p.id === programId);
  const targetCount = target === 'team' ? players.length
    : target === 'group' ? (groups.find((g) => g.id === groupId)?.group_members?.length ?? 0) : picked.length;
  const dayLabel = WEEKDAYS.filter((d) => days.includes(d.iso)).map((d) => d.short).join(' & ');

  async function save() {
    setMsg(null);
    if (!programId) { setMsg({ ok: false, text: 'Bitte ein Programm wählen.' }); return; }
    if (!days.length) { setMsg({ ok: false, text: 'Bitte mindestens einen Tag wählen.' }); return; }
    if (target === 'group' && !groupId) { setMsg({ ok: false, text: 'Bitte eine Gruppe wählen.' }); return; }
    if (target === 'players' && !picked.length) { setMsg({ ok: false, text: 'Bitte Spieler auswählen.' }); return; }
    const { error } = await supabase.from('assignments').insert({
      team_id: m.team_id, program_id: programId, target, group_id: target === 'group' ? groupId : null,
      member_ids: target === 'players' ? picked : [], weekdays: [...days].sort(), start_date: start, end_date: end || null, place, remind
    });
    if (error) { setMsg({ ok: false, text: errorText(error) }); return; }
    setMsg({ ok: true, text: 'Zugewiesen. Die Spieler sehen das Programm an den gewählten Tagen unter «Heute».' });
    load();
  }

  async function removeAssignment(a: Assignment) {
    if (!window.confirm('Diese Zuweisung beenden und löschen?')) return;
    await supabase.from('assignments').delete().eq('id', a.id);
    load();
  }

  const overview = useMemo(() => assignments.map((a) => {
    const p = programs?.find((x) => x.id === a.program_id);
    const itemCount = p?.program_items.length ?? 0;
    const last = lastOccurrence(a);
    const targets = targetMemberIds(a, playerIds, groups);
    let done = 0;
    if (last && itemCount) {
      const day = isoDate(last);
      for (const t of targets) {
        const n = completions.filter((c) => c.assignment_id === a.id && c.member_id === t && c.day === day).length;
        if (n >= itemCount) done++;
      }
    }
    const who = a.target === 'team' ? 'Ganzes Team' : a.target === 'group' ? (groups.find((g) => g.id === a.group_id)?.name ?? 'Gruppe') : `${a.member_ids.length} Spieler`;
    return { a, name: p?.name ?? 'Programm', who, last, done, total: targets.length };
  }), [assignments, programs, groups, completions, playerIds]);

  if (!programs) return <Loading />;

  return (
    <>
      <header className="stack" style={{ gap: 6 }}>
        <h1 className="page-title">Zuweisen</h1>
        <span className="sub">Wer macht welches Programm, wann und wo.</span>
      </header>

      {programs.length === 0 ? (
        <div className="card empty">Erstelle zuerst ein <Link to="/programme">Programm</Link>.</div>
      ) : (
        <div className="cols">
          <div className="col-main stack" style={{ gap: 24 }}>
            <div className="stack" style={{ gap: 8 }}>
              <label className="label" htmlFor="prog">Programm</label>
              <select id="prog" className="select card" style={{ height: 52, fontWeight: 500 }} value={programId} onChange={(e) => setProgramId(e.target.value)}>
                {programs.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.program_items.length} Übungen</option>)}
              </select>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <span className="label">An wen</span>
              <div className="seg full" role="group" aria-label="Ziel">
                <button aria-pressed={target === 'team'} onClick={() => setTarget('team')}>Ganzes Team</button>
                <button aria-pressed={target === 'group'} onClick={() => setTarget('group')}>Gruppe</button>
                <button aria-pressed={target === 'players'} onClick={() => setTarget('players')}>Einzelne</button>
              </div>
              {target === 'team' ? <span className="small muted" style={{ padding: '0 4px' }}>{players.length} Spieler im Team</span> : null}
              {target === 'group' ? (groups.length === 0
                ? <div className="card empty">Noch keine Gruppen. Lege sie unter <Link to="/team">Team</Link> an.</div>
                : <div className="list">{groups.map((g) => (
                    <button key={g.id} className="list-row" onClick={() => setGroupId(g.id)}>
                      <span className="grow">{g.name}</span>
                      <span className="muted">{g.group_members?.length ?? 0}</span>
                      <span style={{ width: 20, color: 'var(--ink)' }}>{groupId === g.id ? <Icon name="check" size={18} stroke={2.6} /> : null}</span>
                    </button>))}</div>) : null}
              {target === 'players' ? (players.length === 0
                ? <div className="card empty">Noch keine Spieler. Teile den Einladungscode unter <Link to="/team">Team</Link>.</div>
                : <div className="list">{players.map((p) => {
                    const on = picked.includes(p.id);
                    return (
                      <button key={p.id} className="list-row" aria-pressed={on} onClick={() => setPicked(on ? picked.filter((x) => x !== p.id) : [...picked, p.id])}>
                        <span className="grow">{p.display_name}</span>
                        <span className="muted small">{p.position ?? ''}</span>
                        <span style={{ width: 20, color: 'var(--ink)' }}>{on ? <Icon name="check" size={18} stroke={2.6} /> : null}</span>
                      </button>);
                  })}</div>) : null}
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <span className="label">Wann und wo</span>
              <div className="card pad stack" style={{ gap: 16 }}>
                <div className="row wrap" style={{ gap: 8 }} role="group" aria-label="Wochentage">
                  {WEEKDAYS.map((d) => (
                    <button key={d.iso} className="day" aria-pressed={days.includes(d.iso)} aria-label={d.long}
                      onClick={() => setDays(days.includes(d.iso) ? days.filter((x) => x !== d.iso) : [...days, d.iso])}>{d.short}</button>
                  ))}
                </div>
                <div className="seg full" role="group" aria-label="Ort">
                  <button aria-pressed={place === 'field'} onClick={() => setPlace('field')}>Vor dem Training</button>
                  <button aria-pressed={place === 'home'} onClick={() => setPlace('home')}>Hausaufgabe</button>
                </div>
                <div className="row wrap">
                  <label className="field grow"><span>Ab</span><input className="input" type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
                  <label className="field grow"><span>Bis (optional)</span><input className="input" type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
                </div>
                <label className="row spread">
                  <span>Erinnerung anzeigen</span>
                  <input type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} style={{ width: 22, height: 22, accentColor: '#39FF14' }} />
                </label>
              </div>
            </div>
          </div>

          <aside className="col-side stack" style={{ gap: 20 }}>
            <section className="card pad stack">
              <h2 style={{ fontSize: 17 }}>Zusammenfassung</h2>
              <span style={{ color: 'var(--text2)', lineHeight: 1.5 }}>
                <strong>{prog?.name ?? '–'}</strong> für <strong>{target === 'team' ? 'das ganze Team' : target === 'group' ? (groups.find((g) => g.id === groupId)?.name ?? 'eine Gruppe') : 'einzelne Spieler'} ({targetCount})</strong>,
                jeweils <strong>{dayLabel || 'kein Tag gewählt'}</strong>, {place === 'field' ? 'vor dem Training auf dem Platz' : 'als Hausaufgabe'}.
              </span>
              <button className="btn btn-primary btn-block" onClick={save}>Zuweisen</button>
              {msg ? <div className={`notice${msg.ok ? '' : ' error'}`} role="status">{msg.text}</div> : null}
            </section>

            <section className="card pad stack" style={{ gap: 16 }}>
              <h2 style={{ fontSize: 17 }}>Aktive Zuweisungen</h2>
              {overview.length === 0 ? <span className="muted small">Noch keine.</span> : overview.map((o) => (
                <div key={o.a.id} className="stack" style={{ gap: 6 }}>
                  <div className="row spread" style={{ alignItems: 'flex-start' }}>
                    <div className="grow">
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{o.name}</div>
                      <div className="small muted">{o.who} · {WEEKDAYS.filter((d) => o.a.weekdays.includes(d.iso)).map((d) => d.short).join(', ')}{o.a.place === 'home' ? ' · Hausaufgabe' : ''}</div>
                    </div>
                    <button className="icon-btn" style={{ width: 32, height: 32 }} aria-label="Zuweisung löschen" onClick={() => removeAssignment(o.a)}><Icon name="trash" size={16} /></button>
                  </div>
                  {o.last ? (
                    <>
                      <div className="row spread small"><span className="muted">Zuletzt {fmtShortDate(isoDate(o.last))}</span><span>{o.done} / {o.total} erledigt</span></div>
                      <div className="progress"><div style={{ width: `${o.total ? (o.done / o.total) * 100 : 0}%` }} /></div>
                    </>
                  ) : <span className="small muted">Noch kein Termin.</span>}
                </div>
              ))}
            </section>
          </aside>
        </div>
      )}
    </>
  );
}
