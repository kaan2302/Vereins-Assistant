import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useMembership, useSession } from '../../lib/session';
import { Icon } from '../../components/ui';

export default function Profile({ theme, toggleTheme }: { theme: string; toggleTheme: () => void }) {
  const m = useMembership();
  const { session, signOut, refresh } = useSession();
  const [name, setName] = useState(m.display_name);
  const [saved, setSaved] = useState(false);

  async function save() {
    if (!name.trim() || name === m.display_name) return;
    await supabase.from('members').update({ display_name: name.trim() }).eq('id', m.id);
    setSaved(true); refresh();
  }

  return (
    <>
      <h1 className="page-title">Profil</h1>
      <div className="list">
        <label className="list-row">
          <span className="grow">Name</span>
          <input className="input" style={{ width: 200, height: 36, textAlign: 'right' }} value={name}
            onChange={(e) => { setName(e.target.value); setSaved(false); }} onBlur={save} />
        </label>
        <div className="list-row"><span className="grow">Team</span><span className="muted">{m.teams.club_name} · {m.teams.team_name}</span></div>
        <div className="list-row"><span className="grow">E-Mail</span><span className="muted small">{session?.user.email}</span></div>
      </div>
      {saved ? <span className="small muted">Gespeichert ✓</span> : null}
      <button className="btn btn-secondary btn-block" onClick={toggleTheme}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />{theme === 'dark' ? 'Heller Modus' : 'Dunkler Modus'}
      </button>
      <button className="btn btn-danger btn-block" onClick={signOut}>Abmelden</button>
      <p className="small muted" style={{ margin: 0 }}>
        Tipp: Öffne die App im Browser und wähle «Zum Home-Bildschirm» (iPhone: Teilen-Symbol), dann startet sie wie eine normale App.
      </p>
    </>
  );
}
