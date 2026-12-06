import { useState, type FormEvent } from 'react';
import { supabase, errorText } from '../lib/supabase';
import { Icon } from '../components/ui';

type Mode = 'login' | 'register' | 'reset';

function authError(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? '';
  if (msg.includes('Invalid login credentials')) return 'E-Mail oder Passwort ist falsch.';
  if (msg.includes('User already registered')) return 'Diese E-Mail ist schon registriert. Melde dich an oder setze dein Passwort zurück.';
  if (msg.includes('Password should be')) return 'Das Passwort muss mindestens 6 Zeichen haben.';
  if (msg.includes('rate limit')) return 'Zu viele Versuche. Bitte warte kurz und versuche es nochmals.';
  return errorText(e);
}

export default function Login() {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null); setInfo(null);
    const mail = email.trim();
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email: mail, password });
      if (error) setErr(authError(error));
    } else if (mode === 'register') {
      const { data, error } = await supabase.auth.signUp({ email: mail, password, options: { emailRedirectTo: window.location.origin } });
      if (error) setErr(authError(error));
      else if (!data.session) {
        if (data.user && (data.user.identities?.length ?? 0) === 0) setErr('Diese E-Mail ist schon registriert. Melde dich an oder setze dein Passwort zurück.');
        else setInfo('Fast geschafft: Bitte bestätige deine E-Mail-Adresse über den Link, den wir dir geschickt haben.');
      }
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(mail, { redirectTo: window.location.origin });
      if (error) setErr(authError(error));
      else setInfo('Wir haben dir einen Link geschickt. Öffne ihn, dann kannst du ein neues Passwort festlegen.');
    }
    setBusy(false);
  }

  async function guest() {
    setBusy(true); setErr(null); setInfo(null);
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      const msg = error.message ?? '';
      setErr(msg.includes('Anonymous sign-ins are disabled')
        ? 'Der Zugang ohne Login ist in Supabase noch nicht aktiviert.'
        : authError(error));
    }
    setBusy(false);
  }

  const switchTo = (m: Mode) => { setMode(m); setErr(null); setInfo(null); };

  return (
    <div className="center-page">
      <div className="auth-card">
        <div className="logo" style={{ color: 'var(--ink)' }}><Icon name="check" size={30} stroke={3} /></div>
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="page-title" style={{ fontSize: 34 }}>Vereins-Assistant</h1>
          <span className="sub">Einwärm- und Athletikprogramme für dein Team.</span>
        </div>

        {mode !== 'reset' ? (
          <div className="seg full" role="group" aria-label="Anmelden oder registrieren">
            <button type="button" aria-pressed={mode === 'login'} onClick={() => switchTo('login')}>Anmelden</button>
            <button type="button" aria-pressed={mode === 'register'} onClick={() => switchTo('register')}>Registrieren</button>
          </div>
        ) : null}

        <form className="stack" onSubmit={submit}>
          <label className="field">
            <span>E-Mail</span>
            <input className="input" type="email" required autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder="name@beispiel.ch" />
          </label>
          {mode !== 'reset' ? (
            <label className="field">
              <span>Passwort{mode === 'register' ? ' (mind. 6 Zeichen)' : ''}</span>
              <input className="input" type="password" required minLength={6} value={password}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                onChange={(e) => setPassword(e.target.value)} />
            </label>
          ) : null}
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Einen Moment …' : mode === 'login' ? 'Anmelden' : mode === 'register' ? 'Konto erstellen' : 'Link zum Zurücksetzen senden'}
          </button>
        </form>

        {mode !== 'reset' ? (
          <button type="button" className="btn btn-secondary btn-block" disabled={busy} onClick={guest}>
            Ohne Login weiter
          </button>
        ) : null}

        {err ? <div className="notice error" role="alert">{err}</div> : null}
        {info ? <div className="notice" role="status">{info}</div> : null}

        {mode === 'login' ? <button type="button" className="btn btn-secondary" onClick={() => switchTo('reset')}>Passwort vergessen?</button> : null}
        {mode === 'reset' ? <button type="button" className="btn btn-secondary" onClick={() => switchTo('login')}>Zurück zur Anmeldung</button> : null}
      </div>
    </div>
  );
}

/** Wird nach dem Öffnen des Zurücksetzen-Links angezeigt. */
export function SetPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setErr(authError(error)); else onDone();
  }

  return (
    <div className="center-page">
      <form className="auth-card" onSubmit={submit}>
        <h1 className="page-title" style={{ fontSize: 30 }}>Neues Passwort</h1>
        <label className="field">
          <span>Passwort (mind. 6 Zeichen)</span>
          <input className="input" type="password" required minLength={6} autoComplete="new-password" value={password}
            onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Speichere …' : 'Passwort speichern'}</button>
        {err ? <div className="notice error" role="alert">{err}</div> : null}
      </form>
    </div>
  );
}
