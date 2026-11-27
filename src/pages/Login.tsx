import { useState, type FormEvent } from 'react';
import { supabase, errorText } from '../lib/supabase';
import { Icon } from '../components/ui';

export default function Login() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin, shouldCreateUser: true }
    });
    setBusy(false);
    if (error) setErr(errorText(error)); else setSent(true);
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    setBusy(false);
    if (error) setErr(errorText(error));
  }

  return (
    <div className="center-page">
      <div className="auth-card">
        <div className="logo" style={{ color: 'var(--ink)' }}><Icon name="check" size={30} stroke={3} /></div>
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="page-title" style={{ fontSize: 34 }}>Vereins-Assistant</h1>
          <span className="sub">Einwärm- und Athletikprogramme für dein Team.</span>
        </div>

        {!sent ? (
          <form className="stack" onSubmit={send}>
            <label className="field">
              <span>E-Mail</span>
              <input className="input" type="email" required autoComplete="email" value={email}
                onChange={(e) => setEmail(e.target.value)} placeholder="name@beispiel.ch" />
            </label>
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Sende …' : 'Code per E-Mail erhalten'}</button>
            <span className="small muted">Kein Passwort nötig. Du bekommst einen 6-stelligen Code.</span>
          </form>
        ) : (
          <form className="stack" onSubmit={verify}>
            <div className="notice">Wir haben dir einen Code an <strong>{email}</strong> geschickt. Du kannst auch direkt auf den Link in der E-Mail tippen.</div>
            <label className="field">
              <span>Code</span>
              <input className="input" inputMode="numeric" autoComplete="one-time-code" required value={code}
                onChange={(e) => setCode(e.target.value)} placeholder="123456" style={{ fontSize: 22, letterSpacing: '0.2em' }} />
            </label>
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Prüfe …' : 'Anmelden'}</button>
            <button type="button" className="btn btn-secondary" onClick={() => { setSent(false); setCode(''); }}>Andere E-Mail</button>
          </form>
        )}
        {err ? <div className="notice error" role="alert">{err}</div> : null}
      </div>
    </div>
  );
}
