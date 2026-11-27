import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { errorText } from '../../lib/supabase';
import { CATEGORIES, categoryVars, fmtMinutes } from '../../lib/types';
import { LIBRARY, TEMPLATES, adoptTemplate, ensureLibraryVideos, libById, previewVideo, type LibraryExercise } from '../../lib/library';
import { Icon, Thumb, VideoPlayer } from '../../components/ui';

export default function StarterPack({ teamId, existingPaths, onChanged }: { teamId: string; existingPaths: string[]; onChanged: () => void }) {
  const nav = useNavigate();
  const [cat, setCat] = useState('Alle');
  const [open, setOpen] = useState<LibraryExercise | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const have = useMemo(() => new Set(existingPaths), [existingPaths]);
  const shown = LIBRARY.filter((e) => cat === 'Alle' || e.category === cat);

  async function addOne(e: LibraryExercise) {
    setBusy(e.id); setMsg(null);
    try { await ensureLibraryVideos(teamId, [e.id]); onChanged(); setMsg({ ok: true, text: `«${e.title}» ist jetzt in deiner Bibliothek.` }); }
    catch (err) { setMsg({ ok: false, text: errorText(err) }); }
    setBusy(null);
  }
  async function addAll() {
    setBusy('all'); setMsg(null);
    try { await ensureLibraryVideos(teamId, LIBRARY.map((e) => e.id)); onChanged(); setMsg({ ok: true, text: 'Alle Übungen sind jetzt in deiner Bibliothek.' }); }
    catch (err) { setMsg({ ok: false, text: errorText(err) }); }
    setBusy(null);
  }
  async function adopt(id: string) {
    const t = TEMPLATES.find((x) => x.id === id)!;
    setBusy(t.id); setMsg(null);
    try { const pid = await adoptTemplate(teamId, t); onChanged(); nav(`/programme/${pid}`); }
    catch (err) { setMsg({ ok: false, text: errorText(err) }); setBusy(null); }
  }

  return (
    <>
      <section className="stack" style={{ gap: 14 }}>
        <h2 className="section-title">Fertige Programme</h2>
        <div className="grid-videos" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
          {TEMPLATES.map((t) => {
            const secs = t.items.reduce((s, i) => s + (libById(i.id)?.durationSec ?? 0), 0);
            return (
              <div key={t.id} className="card pad stack" style={{ gap: 8 }}>
                <span style={{ fontWeight: 600, fontSize: 17 }}>{t.name}</span>
                <span className="small muted">{t.description} · {t.items.length} Übungen{secs ? ` · ${fmtMinutes(secs)}` : ''}</span>
                <div className="row" style={{ gap: 6 }}>
                  {t.items.slice(0, 5).map((i) => <Thumb key={i.id} small video={{ category: libById(i.id)!.category as never, duration_sec: null, storage_path: `lib:${i.id}.mp4` }} />)}
                </div>
                {t.note ? <span className="small" style={{ color: 'var(--danger)' }}>{t.note}</span> : null}
                <button className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: 4 }} disabled={!!busy} onClick={() => adopt(t.id)}>
                  {busy === t.id ? 'Wird übernommen …' : 'Übernehmen'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="stack" style={{ gap: 16 }}>
        <div className="row wrap spread">
          <h2 className="section-title">Alle {LIBRARY.length} Übungen</h2>
          <button className="btn btn-secondary" disabled={!!busy} onClick={addAll}>{busy === 'all' ? 'Füge hinzu …' : 'Alle in meine Bibliothek'}</button>
        </div>
        <div className="seg" role="group" aria-label="Kategorie" style={{ alignSelf: 'flex-start' }}>
          {['Alle', ...CATEGORIES].map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        {msg ? <div className={`notice${msg.ok ? '' : ' error'}`} role="status">{msg.text}</div> : null}
        <div className="grid-videos">
          {shown.map((e) => {
            const added = have.has(`lib:${e.id}.mp4`);
            return (
              <div key={e.id} className="stack" style={{ gap: 10 }}>
                <button className="tile" onClick={() => setOpen(e)} aria-label={`${e.title} ansehen`}>
                  <Thumb video={{ category: e.category as never, duration_sec: e.durationSec, storage_path: `lib:${e.id}.mp4` }} />
                </button>
                <div className="row" style={{ alignItems: 'flex-start', gap: 6 }}>
                  <div className="grow stack" style={{ gap: 2, paddingLeft: 2 }}>
                    <span className="small" style={{ fontWeight: 600, color: categoryVars(e.category).color }}>{e.category}</span>
                    <span style={{ fontWeight: 600 }}>{e.title}</span>
                    <span className="small muted">{e.dose}</span>
                  </div>
                  {added
                    ? <span className="icon-btn ink" aria-label="In deiner Bibliothek"><Icon name="check" size={20} stroke={2.6} /></span>
                    : <button className="icon-btn ink" aria-label={`${e.title} hinzufügen`} disabled={!!busy} onClick={() => addOne(e)}><Icon name="plus" size={24} /></button>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      {open ? <VideoPlayer video={previewVideo(open)} reps={open.dose} onClose={() => setOpen(null)}
        footer={have.has(`lib:${open.id}.mp4`) ? <span className="small muted">Schon in deiner Bibliothek.</span>
          : <button className="btn btn-primary btn-block" onClick={() => { addOne(open); setOpen(null); }}>Zu meiner Bibliothek hinzufügen</button>} /> : null}
    </>
  );
}
