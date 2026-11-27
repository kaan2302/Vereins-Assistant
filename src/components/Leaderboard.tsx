import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { addDays, isoDate } from '../lib/dates';

interface Row { id: string; name: string; count: number }

/** Rangliste: erledigte Übungen der letzten 30 Tage pro Spieler. */
export function useLeaderboard(teamId: string) {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    (async () => {
      const since = isoDate(addDays(new Date(), -30));
      const [m, a] = await Promise.all([
        supabase.from('members').select('id, display_name').eq('team_id', teamId).eq('role', 'player'),
        supabase.from('assignments').select('id').eq('team_id', teamId)
      ]);
      const ids = (a.data ?? []).map((x) => x.id);
      const counts: Record<string, number> = {};
      if (ids.length) {
        const c = await supabase.from('completions').select('member_id').in('assignment_id', ids).gte('day', since);
        for (const x of c.data ?? []) counts[x.member_id] = (counts[x.member_id] ?? 0) + 1;
      }
      setRows((m.data ?? []).map((x) => ({ id: x.id, name: x.display_name, count: counts[x.id] ?? 0 }))
        .sort((p, q) => q.count - p.count || p.name.localeCompare(q.name)));
    })();
  }, [teamId]);
  return rows;
}

export function Leaderboard({ teamId, meId, limit = 5, title = 'Team-Rangliste' }: { teamId: string; meId?: string; limit?: number; title?: string }) {
  const rows = useLeaderboard(teamId);
  if (!rows || rows.length === 0) return null;
  const top = rows.slice(0, limit);
  const myIndex = meId ? rows.findIndex((r) => r.id === meId) : -1;
  const max = Math.max(1, rows[0].count);
  const line = (r: Row, i: number) => (
    <div key={r.id} className="row" style={{ gap: 12, padding: '8px 0' }}>
      <span style={{ width: 22, fontWeight: 700, color: i === 0 ? 'var(--ink)' : 'var(--muted)' }}>{i + 1}</span>
      <div className="grow stack" style={{ gap: 4 }}>
        <div className="row spread" style={{ fontSize: 14 }}>
          <span style={{ fontWeight: r.id === meId ? 700 : 500 }}>{r.name}{r.id === meId ? ' (du)' : ''}</span>
          <span className="muted">{r.count}</span>
        </div>
        <div className="progress"><div style={{ width: `${(r.count / max) * 100}%` }} /></div>
      </div>
    </div>
  );
  return (
    <section className="card pad stack" style={{ gap: 4, borderRadius: 20 }}>
      <div className="row spread"><h2 style={{ fontSize: 17 }}>{title}</h2><span className="small muted">Übungen · 30 Tage</span></div>
      {top.map(line)}
      {myIndex >= limit ? <><div className="small muted" style={{ textAlign: 'center' }}>…</div>{line(rows[myIndex], myIndex)}</> : null}
    </section>
  );
}

const BADGES = [
  { key: 's3', label: '3er-Serie', test: (s: number) => s >= 3 },
  { key: 's7', label: '7er-Serie', test: (s: number) => s >= 7 },
  { key: 's14', label: '14er-Serie', test: (s: number) => s >= 14 },
  { key: 's30', label: '30er-Serie', test: (s: number) => s >= 30 }
];

export function Badges({ streak, total }: { streak: number; total: number }) {
  const all = [
    ...BADGES.map((b) => ({ label: b.label, on: b.test(streak) })),
    { label: '50 Übungen', on: total >= 50 }, { label: '100 Übungen', on: total >= 100 }
  ];
  return (
    <section className="card pad stack" style={{ gap: 10, borderRadius: 20 }}>
      <h2 style={{ fontSize: 17 }}>Abzeichen</h2>
      <div className="row wrap" style={{ gap: 8 }}>
        {all.map((b) => (
          <span key={b.label} className="pill" style={{ fontSize: 13, padding: '6px 12px', background: b.on ? 'var(--accent)' : 'var(--fill)', color: b.on ? 'var(--on-accent)' : 'var(--faint)', fontWeight: b.on ? 700 : 500 }}>
            {b.on ? '★ ' : ''}{b.label}
          </span>
        ))}
      </div>
    </section>
  );
}
