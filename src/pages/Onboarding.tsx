import { useState, type FormEvent } from 'react';
import { supabase, errorText } from '../lib/supabase';
import { useSession } from '../lib/session';

export default function Onboarding() {
  const { refresh, selectTeam, signOut } = useSession();
  const [mode, setMode] = useState<'join' | 'create'>('join');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState({ club: '', team: '', name: '', code: '', position: '' });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    const res = mode === 'create'
      ? await supabase.rpc('create_team', { p_club: f.club, p_team: f.team, p_name: f.name })
      : await supabase.rpc('join_team', { p_code: f.code, p_name: f.name, p_position: f.position });
    setBusy(false);
    if (res.error) { setErr(errorText(res.error)); return; }
    selectTeam(res.data as string);
    await refresh();
  }

  return (
    <div className="center-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="page-title" style={{ fontSize: 34 }}>Willkommen</h1>
          <span className="sub">Tritt deinem Team bei oder erstelle als Trainer ein neues.</span>
        </div>
        <div className="seg full" role="group" aria-label="Auswahl">
          <button type="button" aria-pressed={mode === 'join'} onClick={() => setMode('join')}>Team beitreten</button>
          <button type="button" aria-pressed={mode === 'create'} onClick={() => setMode('create')}>Team erstellen</button>
        </div>

        <div className="card pad stack">
          {mode === 'join' ? (
            <>
              <label className="field"><span>Einladungscode vom Trainer</span>
                <input className="input" required value={f.code} onChange={set('code')} placeholder="z.B. 7F3A9C"
                  style={{ textTransform: 'uppercase', letterSpacing: '0.15em' }} /></label>
              <label className="field"><span>Dein Name</span>
                <input className="input" required value={f.name} onChange={set('name')} placeholder="Vorname Nachname" /></label>
              <label className="field"><span>Position (optional)</span>
                <select className="select" value={f.position} onChange={set('position')}>
                  <option value="">–</option><option>Tor</option><option>Verteidigung</option><option>Mittelfeld</option><option>Sturm</option>
                </select></label>
            </>
          ) : (
            <>
              <label className="field"><span>Verein</span>
                <input className="input" required value={f.club} onChange={set('club')} placeholder="z.B. SC Binningen" /></label>
              <label className="field"><span>Team</span>
                <input className="input" required value={f.team} onChange={set('team')} placeholder="z.B. 1. Mannschaft" /></label>
              <label className="field"><span>Dein Name</span>
                <input className="input" required value={f.name} onChange={set('name')} placeholder="Vorname Nachname" /></label>
            </>
          )}
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Einen Moment …' : mode === 'join' ? 'Beitreten' : 'Team erstellen'}</button>
        {err ? <div className="notice error" role="alert">{err}</div> : null}
        <button type="button" className="btn btn-secondary" onClick={signOut}>Abmelden</button>
      </form>
    </div>
  );
}
