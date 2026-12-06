import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { supabase, errorText } from '../../lib/supabase';
import { useMembership } from '../../lib/session';
import { CATEGORIES, INTENSITIES, MATERIALS, categoryVars, type Video } from '../../lib/types';
import { Dialog, Icon, Loading, Thumb, VideoPlayer } from '../../components/ui';
import { isLibVideo } from '../../lib/library';
import StarterPack from './StarterPack';

const MAX_BYTES = 50 * 1024 * 1024;

function readDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    const url = URL.createObjectURL(file);
    v.preload = 'metadata';
    v.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(Number.isFinite(v.duration) ? Math.round(v.duration) : null); };
    v.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    v.src = url;
  });
}

function UploadDialog({ teamId, onClose, onDone }: { teamId: string; onClose: () => void; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [f, setF] = useState({ title: '', reps: '', category: 'Aktivierung', material: 'Ohne Material', intensity: 'Mittel', coaching: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!file) { setErr('Bitte ein Video wählen.'); return; }
    if (file.size > MAX_BYTES) { setErr('Das Video ist grösser als 50 MB. Bitte kürzer filmen oder komprimieren.'); return; }
    setBusy(true); setErr(null);
    const duration = await readDuration(file);
    const ext = (file.name.split('.').pop() || 'mp4').toLowerCase();
    const path = `${teamId}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from('videos').upload(path, file, { contentType: file.type || 'video/mp4' });
    if (up.error) { setBusy(false); setErr(errorText(up.error)); return; }
    const { error } = await supabase.from('videos').insert({
      team_id: teamId, title: f.title.trim(), reps: f.reps.trim(), category: f.category, material: f.material, intensity: f.intensity,
      coaching_points: f.coaching.trim() || null, duration_sec: duration, storage_path: path
    });
    setBusy(false);
    if (error) { setErr(errorText(error)); await supabase.storage.from('videos').remove([path]); return; }
    onDone();
  }

  return (
    <Dialog title="Video hochladen" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label className="field"><span>Video (max. 50 MB)</span>
          <input className="input" style={{ paddingTop: 10 }} type="file" accept="video/*" required
            onChange={(e) => { const x = e.target.files?.[0] ?? null; setFile(x); if (x && !f.title) setF({ ...f, title: x.name.replace(/\.[^.]+$/, '') }); }} />
        </label>
        <label className="field"><span>Titel</span>
          <input className="input" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="z.B. Nordic Hamstrings" /></label>
        <label className="field"><span>Frequenz</span>
          <input className="input" value={f.reps} onChange={(e) => setF({ ...f, reps: e.target.value })} placeholder="z.B. 3 × 10 oder 2 × 30 Sek." /></label>
        <div className="row wrap">
          <label className="field grow"><span>Kategorie</span>
            <select className="select" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="field grow"><span>Material</span>
            <select className="select" value={f.material} onChange={(e) => setF({ ...f, material: e.target.value })}>
              {MATERIALS.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="field grow"><span>Intensität</span>
            <select className="select" value={f.intensity} onChange={(e) => setF({ ...f, intensity: e.target.value })}>
              {INTENSITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>
        <label className="field"><span>Coaching-Punkte (optional)</span>
          <textarea className="textarea" value={f.coaching} onChange={(e) => setF({ ...f, coaching: e.target.value })}
            placeholder={'Knie über dem Fuss\nRumpf stabil halten'} /></label>
        {err ? <div className="notice error" role="alert">{err}</div> : null}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Lädt hoch …' : 'Hochladen'}</button>
      </form>
    </Dialog>
  );
}

function EditDialog({ video, onClose, onDone }: { video: Video; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({
    title: video.title, reps: video.reps ?? '', category: video.category as string, material: video.material,
    intensity: video.intensity, coaching: video.coaching_points ?? ''
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    const { error } = await supabase.from('videos').update({
      title: f.title.trim(), reps: f.reps.trim(), category: f.category, material: f.material, intensity: f.intensity,
      coaching_points: f.coaching.trim() || null
    }).eq('id', video.id);
    setBusy(false);
    if (error) setErr(errorText(error)); else onDone();
  }

  return (
    <Dialog title="Übung bearbeiten" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label className="field"><span>Titel</span>
          <input className="input" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
        <label className="field"><span>Frequenz</span>
          <input className="input" value={f.reps} onChange={(e) => setF({ ...f, reps: e.target.value })} placeholder="z.B. 3 × 10 oder 2 × 30 Sek." /></label>
        <div className="row wrap">
          <label className="field grow"><span>Kategorie</span>
            <select className="select" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="field grow"><span>Material</span>
            <select className="select" value={f.material} onChange={(e) => setF({ ...f, material: e.target.value })}>
              {MATERIALS.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="field grow"><span>Intensität</span>
            <select className="select" value={f.intensity} onChange={(e) => setF({ ...f, intensity: e.target.value })}>
              {INTENSITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>
        <label className="field"><span>Coaching-Punkte (optional)</span>
          <textarea className="textarea" value={f.coaching} onChange={(e) => setF({ ...f, coaching: e.target.value })} /></label>
        {err ? <div className="notice error" role="alert">{err}</div> : null}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Speichere …' : 'Speichern'}</button>
      </form>
    </Dialog>
  );
}

export default function Library() {
  const m = useMembership();
  const [videos, setVideos] = useState<Video[] | null>(null);
  const [cat, setCat] = useState('Alle');
  const [q, setQ] = useState('');
  const [upload, setUpload] = useState(false);
  const [open, setOpen] = useState<Video | null>(null);
  const [editing, setEditing] = useState<Video | null>(null);
  const [tab, setTab] = useState<'mine' | 'starter'>('mine');

  const load = useCallback(async () => {
    const { data } = await supabase.from('videos').select('*').eq('team_id', m.team_id).order('created_at', { ascending: false });
    setVideos((data as Video[]) ?? []);
  }, [m.team_id]);
  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => (videos ?? []).filter((v) =>
    (cat === 'Alle' || v.category === cat) && v.title.toLowerCase().includes(q.trim().toLowerCase())), [videos, cat, q]);

  async function remove(v: Video) {
    if (!window.confirm(`«${v.title}» löschen? Es verschwindet auch aus allen Programmen.`)) return;
    await supabase.from('videos').delete().eq('id', v.id);
    if (!isLibVideo(v.storage_path)) await supabase.storage.from('videos').remove([v.storage_path]);
    setOpen(null); load();
  }

  return (
    <>
      <header className="page-head">
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="page-title">Bibliothek</h1>
          <span className="sub">{videos ? `${videos.length} Übungen` : ' '}</span>
        </div>
        <div className="row wrap">
          <label className="search"><Icon name="search" size={16} />
            <span className="sr-only">Übungen suchen</span>
            <input type="search" placeholder="Suchen" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <button className="btn btn-primary" onClick={() => setUpload(true)}><Icon name="upload" size={16} />Video hochladen</button>
        </div>
      </header>

      <div className="seg full" role="group" aria-label="Ansicht" style={{ maxWidth: 420 }}>
        <button aria-pressed={tab === 'mine'} onClick={() => setTab('mine')}>Meine Übungen</button>
        <button aria-pressed={tab === 'starter'} onClick={() => setTab('starter')}>Startpaket</button>
      </div>

      {tab === 'starter' ? <StarterPack teamId={m.team_id} existingPaths={(videos ?? []).map((v) => v.storage_path)} onChanged={load} /> : <>
      <div className="seg" role="group" aria-label="Kategorie" style={{ alignSelf: 'flex-start' }}>
        {['Alle', ...CATEGORIES].map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
      </div>

      {!videos ? <Loading /> : shown.length === 0 ? (
        <div className="card empty">
          {videos.length === 0 ? <>Noch keine Übungen. Übernimm fertige Programme aus dem <button className="btn btn-secondary" style={{ height: 32, padding: '0 12px', margin: '0 4px' }} onClick={() => setTab('starter')}>Startpaket</button> oder lade eigene Videos hoch.</> : 'Keine Übung passt zum Filter.'}
        </div>
      ) : (
        <div className="grid-videos">
          {shown.map((v) => (
            <button key={v.id} className="tile" onClick={() => setOpen(v)}>
              <Thumb video={v} />
              <div className="stack" style={{ gap: 2, padding: '0 2px' }}>
                <span className="small" style={{ fontWeight: 600, color: categoryVars(v.category).color }}>{v.category}</span>
                <span style={{ fontWeight: 600 }}>{v.title}</span>
                <span className="small muted">{v.reps ? `${v.reps} · ` : ''}{v.material}</span>
              </div>
            </button>
          ))}
        </div>
      )}
      </>}

      {upload ? <UploadDialog teamId={m.team_id} onClose={() => setUpload(false)} onDone={() => { setUpload(false); load(); }} /> : null}
      {open ? <VideoPlayer video={open} reps={open.reps} onClose={() => setOpen(null)}
        footer={<div className="row wrap">
          <button className="btn btn-primary grow" onClick={() => { setEditing(open); setOpen(null); }}>Bearbeiten</button>
          <button className="btn btn-danger" onClick={() => remove(open)}><Icon name="trash" size={16} />Löschen</button>
        </div>} /> : null}
      {editing ? <EditDialog video={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} /> : null}
    </>
  );
}
