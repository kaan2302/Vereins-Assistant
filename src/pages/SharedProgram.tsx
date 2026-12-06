import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Video } from '../lib/types';
import { fmtMinutes } from '../lib/types';
import { Icon, Loading, Ring, Thumb, VideoPlayer } from '../components/ui';

interface Shared { name: string; team: string; items: { id: string; reps: string; video: Video }[] }

function readDone(key: string): string[] {
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
}

/** Öffentliche Ansicht eines Programms über einen Link – ohne Login. */
export default function SharedProgram() {
  const { token } = useParams();
  const [data, setData] = useState<Shared | null | undefined>(undefined);
  const [open, setOpen] = useState<Shared['items'][number] | null>(null);
  const key = `va.done.${token}.${new Date().toISOString().slice(0, 10)}`;
  const [done, setDone] = useState<string[]>(() => readDone(key));

  useEffect(() => {
    supabase.rpc('public_program', { p_token: token }).then(({ data: d }) => setData((d as Shared) ?? null));
  }, [token]);

  function toggle(id: string) {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ }
  }

  if (data === undefined) return <div className="center-page"><Loading /></div>;
  if (data === null) {
    return (
      <div className="center-page"><div className="auth-card">
        <h1 className="page-title" style={{ fontSize: 28 }}>Link ungültig</h1>
        <p className="sub">Dieses Programm gibt es nicht mehr. Frag deinen Trainer nach dem neuen Link.</p>
      </div></div>
    );
  }

  const secs = data.items.reduce((s, i) => s + (i.video.duration_sec ?? 0), 0);
  const n = data.items.filter((i) => done.includes(i.id)).length;

  return (
    <main className="stack" style={{ maxWidth: 640, margin: '0 auto', padding: '28px 16px 60px', gap: 18 }}>
      <header className="stack" style={{ gap: 2 }}>
        <span className="eyebrow">{data.team}</span>
        <h1 className="page-title">{data.name}</h1>
      </header>

      <section className="card" style={{ borderRadius: 20, overflow: 'hidden' }} aria-label={data.name}>
        <div className="row" style={{ padding: '18px 18px 14px', gap: 16 }}>
          <Ring done={n} total={data.items.length} />
          <div className="grow">
            <div style={{ fontSize: 19, fontWeight: 700, letterSpacing: '-0.015em' }}>{data.items.length} Übungen</div>
            <div className="small muted">{secs ? `ca. ${fmtMinutes(secs)} · ` : ''}Tippe eine Übung an für das Video</div>
          </div>
        </div>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {data.items.map((it) => {
            const on = done.includes(it.id);
            return (
              <li key={it.id} className="row" style={{ borderTop: '1px solid var(--sep)', padding: '6px 10px 6px 16px', gap: 12 }}>
                <button className={`check${on ? ' on' : ''}`} aria-pressed={on} aria-label={`${it.video.title} ${on ? 'nicht erledigt' : 'erledigt'}`}
                  onClick={() => toggle(it.id)} style={{ width: 28, height: 28 }}>
                  {on ? <Icon name="check" size={15} stroke={3.2} /> : null}
                </button>
                <button className="grow" onClick={() => setOpen(it)}
                  style={{ border: 0, background: 'transparent', textAlign: 'left', padding: '8px 0', minHeight: 44 }}>
                  <div style={{ fontWeight: 500, color: on ? 'var(--faint)' : 'var(--text)' }}>{it.video.title}</div>
                  <div className="small muted">{it.reps || it.video.category}</div>
                </button>
                <button style={{ border: 0, background: 'transparent', padding: 0 }} aria-label={`${it.video.title} abspielen`} onClick={() => setOpen(it)}>
                  <Thumb video={it.video} small />
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {open ? (
        <VideoPlayer video={open.video} reps={open.reps} onClose={() => setOpen(null)}
          footer={<button className={`btn btn-block ${done.includes(open.id) ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => { toggle(open.id); setOpen(null); }}>{done.includes(open.id) ? 'Als offen markieren' : 'Erledigt'}</button>} />
      ) : null}
    </main>
  );
}
