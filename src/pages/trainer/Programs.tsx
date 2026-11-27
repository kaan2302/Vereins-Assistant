import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase, errorText } from '../../lib/supabase';
import { useMembership } from '../../lib/session';
import { fmtMinutes, type Program } from '../../lib/types';
import { Icon, Loading } from '../../components/ui';

interface Row extends Program { program_items: { videos: { duration_sec: number | null } | null }[] }

export default function Programs() {
  const m = useMembership();
  const nav = useNavigate();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [name, setName] = useState('');
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('programs').select('*, program_items(videos(duration_sec))').eq('team_id', m.team_id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setRows((data as Row[]) ?? []));
  }, [m.team_id]);

  async function create(e: FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase.from('programs').insert({ team_id: m.team_id, name: name.trim() }).select().single();
    if (error) { setErr(errorText(error)); return; }
    nav(`/programme/${data.id}`);
  }

  return (
    <>
      <header className="page-head">
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="page-title">Programme</h1>
          <span className="sub">Stelle Übungen zu Einwärm- und Athletikprogrammen zusammen.</span>
        </div>
      </header>

      <form className="row wrap" onSubmit={create}>
        <input className="input" style={{ maxWidth: 360 }} required value={name} onChange={(e) => setName(e.target.value)}
          placeholder="Name, z.B. Warm-up Dienstag" aria-label="Name des neuen Programms" />
        <button className="btn btn-primary">Neues Programm</button>
      </form>
      {err ? <div className="notice error">{err}</div> : null}

      {!rows ? <Loading /> : rows.length === 0 ? (
        <div className="card empty">Noch keine Programme. Lege oben dein erstes an.</div>
      ) : (
        <div className="list">
          {rows.map((p) => {
            const secs = p.program_items.reduce((s, i) => s + (i.videos?.duration_sec ?? 0), 0);
            return (
              <Link key={p.id} to={`/programme/${p.id}`} className="list-row" style={{ color: 'var(--text)' }}>
                <div className="grow">
                  <div className="title">{p.name}</div>
                  <div className="meta">{p.program_items.length} Übungen{secs ? ` · ${fmtMinutes(secs)}` : ''}</div>
                </div>
                <span style={{ color: 'var(--faint)' }}><Icon name="chev" size={18} /></span>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
