import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useMembership } from '../../lib/session';
import type { Assignment, Completion, Group, Program, ProgramItem, Video } from '../../lib/types';
import { addDays, fmtLongDate, isoDate, occursOn } from '../../lib/dates';
import { Icon, Loading, Ring, Thumb, VideoPlayer } from '../../components/ui';
import { Badges, Leaderboard } from '../../components/Leaderboard';

interface ProgramFull extends Program { program_items: (ProgramItem & { videos: Video | null })[] }

export default function Today() {
  const m = useMembership();
  const [assignments, setAssignments] = useState<Assignment[] | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [programs, setPrograms] = useState<ProgramFull[]>([]);
  const [done, setDone] = useState<Completion[]>([]);
  const [open, setOpen] = useState<{ a: Assignment; item: ProgramFull['program_items'][number] } | null>(null);
  const today = useMemo(() => new Date(), []);
  const todayIso = isoDate(today);

  const load = useCallback(async () => {
    const since = isoDate(addDays(today, -60));
    const [a, g, p, c] = await Promise.all([
      supabase.from('assignments').select('*').eq('team_id', m.team_id),
      supabase.from('groups').select('*, group_members(member_id)').eq('team_id', m.team_id),
      supabase.from('programs').select('*, program_items(*, videos(*))').eq('team_id', m.team_id),
      supabase.from('completions').select('*').eq('member_id', m.id).gte('day', since)
    ]);
    setAssignments((a.data as Assignment[]) ?? []);
    setGroups((g.data as Group[]) ?? []);
    setPrograms(((p.data as ProgramFull[]) ?? []).map((x) => ({
      ...x, program_items: [...x.program_items].filter((i) => i.videos).sort((u, v) => u.position - v.position)
    })));
    setDone((c.data as Completion[]) ?? []);
  }, [m.team_id, m.id, today]);
  useEffect(() => { load(); }, [load]);

  const mine = useMemo(() => (assignments ?? []).filter((a) => {
    if (a.target === 'team') return true;
    if (a.target === 'players') return a.member_ids.includes(m.id);
    return groups.find((g) => g.id === a.group_id)?.group_members?.some((x) => x.member_id === m.id) ?? false;
  }), [assignments, groups, m.id]);

  const programOf = (a: Assignment) => programs.find((p) => p.id === a.program_id);
  const isDone = (a: Assignment, itemId: string, day = todayIso) =>
    done.some((c) => c.assignment_id === a.id && c.program_item_id === itemId && c.day === day);
  const complete = (a: Assignment, day: string) => {
    const p = programOf(a);
    return !!p && p.program_items.length > 0 && p.program_items.every((i) => isDone(a, i.id, day));
  };

  const todays = mine.filter((a) => occursOn(a, today) && programOf(a));

  const streak = useMemo(() => {
    let n = 0;
    for (let i = 0; i < 60; i++) {
      const d = addDays(today, -i), day = isoDate(d);
      const occ = mine.filter((a) => occursOn(a, d) && programOf(a)?.program_items.length);
      if (!occ.length) continue;
      const all = occ.every((a) => complete(a, day));
      if (all) n++;
      else if (i === 0) continue;
      else break;
    }
    return n;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine, done, programs, today]);

  const upcoming = useMemo(() => {
    const out: { day: Date; names: string[] }[] = [];
    for (let i = 1; i <= 7; i++) {
      const d = addDays(today, i);
      const names = mine.filter((a) => occursOn(a, d)).map((a) => programOf(a)?.name).filter(Boolean) as string[];
      if (names.length) out.push({ day: d, names });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine, programs, today]);

  async function toggle(a: Assignment, itemId: string) {
    const existing = done.find((c) => c.assignment_id === a.id && c.program_item_id === itemId && c.day === todayIso);
    if (existing) {
      setDone(done.filter((c) => c.id !== existing.id));
      await supabase.from('completions').delete().eq('id', existing.id);
    } else {
      const temp: Completion = { id: `tmp-${itemId}`, assignment_id: a.id, member_id: m.id, day: todayIso, program_item_id: itemId };
      setDone((d) => [...d, temp]);
      const { data } = await supabase.from('completions')
        .insert({ assignment_id: a.id, member_id: m.id, day: todayIso, program_item_id: itemId }).select().single();
      if (data) setDone((d) => d.map((c) => (c.id === temp.id ? (data as Completion) : c)));
      else setDone((d) => d.filter((c) => c.id !== temp.id));
    }
  }

  if (!assignments) return <Loading />;

  return (
    <>
      <header className="row spread" style={{ alignItems: 'flex-end' }}>
        <div className="stack" style={{ gap: 2 }}>
          <span className="eyebrow">{fmtLongDate(today)}</span>
          <h1 className="page-title">Heute</h1>
        </div>
        <span className="pill" style={{ fontSize: 13 }}>Hallo {m.display_name.split(' ')[0]}</span>
      </header>

      {todays.length === 0 ? (
        <div className="card empty">Heute steht nichts an. Geniess den freien Tag.</div>
      ) : todays.map((a) => {
        const p = programOf(a)!;
        const n = p.program_items.filter((i) => isDone(a, i.id)).length;
        const secs = p.program_items.reduce((s, i) => s + (i.videos?.duration_sec ?? 0), 0);
        return (
          <section key={a.id} className="card" style={{ borderRadius: 20, overflow: 'hidden' }} aria-label={p.name}>
            <div className="row" style={{ padding: '18px 18px 14px', gap: 16 }}>
              <Ring done={n} total={p.program_items.length} />
              <div className="grow">
                <div style={{ fontSize: 19, fontWeight: 700, letterSpacing: '-0.015em' }}>{p.name}</div>
                <div className="small muted">{a.place === 'home' ? 'Hausaufgabe' : 'Vor dem Training'}{secs ? ` · ${Math.max(1, Math.round(secs / 60))} Min` : ''}</div>
              </div>
            </div>
            <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {p.program_items.map((it) => {
                const on = isDone(a, it.id);
                return (
                  <li key={it.id} className="row" style={{ borderTop: '1px solid var(--sep)', padding: '6px 10px 6px 16px', gap: 12 }}>
                    <button className={`check${on ? ' on' : ''}`} aria-pressed={on} aria-label={`${it.videos!.title} ${on ? 'nicht erledigt' : 'erledigt'}`}
                      onClick={() => toggle(a, it.id)} style={{ width: 28, height: 28 }}>
                      {on ? <Icon name="check" size={15} stroke={3.2} /> : null}
                    </button>
                    <button className="grow" onClick={() => setOpen({ a, item: it })}
                      style={{ border: 0, background: 'transparent', textAlign: 'left', padding: '8px 0', minHeight: 44 }}>
                      <div style={{ fontWeight: 500, color: on ? 'var(--faint)' : 'var(--text)' }}>{it.videos!.title}</div>
                      <div className="small muted">{it.reps || it.videos!.reps || it.videos!.category}</div>
                    </button>
                    <button style={{ border: 0, background: 'transparent', padding: 0 }} aria-label={`${it.videos!.title} abspielen`} onClick={() => setOpen({ a, item: it })}>
                      <Thumb video={it.videos!} small />
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      <section className="row" style={{ gap: 12, alignItems: 'stretch' }}>
        <div className="card grow stack" style={{ padding: '14px 16px', gap: 4, borderRadius: 20 }}>
          <span className="small muted">Nächste Termine</span>
          {upcoming.length === 0 ? <span style={{ fontWeight: 600 }}>Keine in den nächsten 7 Tagen</span> : upcoming.slice(0, 3).map((u) => (
            <span key={isoDate(u.day)} style={{ fontSize: 14 }}>
              <strong>{u.day.toLocaleDateString('de-CH', { weekday: 'short' })}</strong> {u.names.join(', ')}
            </span>
          ))}
        </div>
        <div className="card stack" style={{ width: 116, padding: '14px 16px', gap: 2, borderRadius: 20 }}>
          <span className="small muted">Serie</span>
          <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em' }}>{streak}</span>
          <span className="small muted">Trainings</span>
        </div>
      </section>

      <Leaderboard teamId={m.team_id} meId={m.id} />
      <Badges streak={streak} total={done.length} />

      {open && open.item.videos ? (
        <VideoPlayer video={open.item.videos} reps={open.item.reps || open.item.videos.reps} onClose={() => setOpen(null)}
          footer={(() => {
            const on = isDone(open.a, open.item.id);
            return <button className={`btn btn-block ${on ? 'btn-secondary' : 'btn-primary'}`}
              onClick={() => { toggle(open.a, open.item.id); setOpen(null); }}>{on ? 'Als offen markieren' : 'Erledigt'}</button>;
          })()} />
      ) : null}
    </>
  );
}
