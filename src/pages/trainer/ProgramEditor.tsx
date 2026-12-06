import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useMembership } from '../../lib/session';
import { categoryVars, fmtDuration, fmtMinutes, type Program, type ProgramItem, type Video } from '../../lib/types';
import { Icon, Loading, Thumb, VideoPlayer } from '../../components/ui';

export default function ProgramEditor() {
  const { id } = useParams();
  const m = useMembership();
  const nav = useNavigate();
  const [program, setProgram] = useState<Program | null>(null);
  const [items, setItems] = useState<ProgramItem[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Video | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const [p, it, v] = await Promise.all([
      supabase.from('programs').select('*').eq('id', id!).single(),
      supabase.from('program_items').select('*, videos(*)').eq('program_id', id!).order('position'),
      supabase.from('videos').select('*').eq('team_id', m.team_id).order('title')
    ]);
    setProgram(p.data as Program);
    setItems((it.data as ProgramItem[]) ?? []);
    setVideos((v.data as Video[]) ?? []);
  }, [id, m.team_id]);
  useEffect(() => { load(); }, [load]);

  const flash = () => { setSaved(true); window.setTimeout(() => setSaved(false), 1200); };
  const total = items.reduce((s, i) => s + (i.videos?.duration_sec ?? 0), 0);
  const library = useMemo(() => videos.filter((v) => v.title.toLowerCase().includes(q.trim().toLowerCase())), [videos, q]);

  async function rename(name: string) {
    if (!program || !name.trim() || name === program.name) return;
    await supabase.from('programs').update({ name: name.trim() }).eq('id', program.id);
    setProgram({ ...program, name: name.trim() }); flash();
  }
  async function add(v: Video) {
    const position = items.length ? Math.max(...items.map((i) => i.position)) + 1 : 0;
    const { data } = await supabase.from('program_items').insert({ program_id: id, video_id: v.id, position, reps: '' }).select('*, videos(*)').single();
    if (data) setItems([...items, data as ProgramItem]);
  }
  async function remove(it: ProgramItem) {
    await supabase.from('program_items').delete().eq('id', it.id);
    setItems(items.filter((x) => x.id !== it.id));
  }
  async function setReps(it: ProgramItem, reps: string) {
    if (reps === it.reps) return;
    await supabase.from('program_items').update({ reps }).eq('id', it.id);
    setItems(items.map((x) => (x.id === it.id ? { ...x, reps } : x))); flash();
  }
  async function move(index: number, dir: -1 | 1) {
    const j = index + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[index], next[j]] = [next[j], next[index]];
    const renum = next.map((x, k) => ({ ...x, position: k }));
    setItems(renum);
    await Promise.all(renum.map((x) => supabase.from('program_items').update({ position: x.position }).eq('id', x.id)));
  }
  async function share() {
    if (!program) return;
    const { data, error } = await supabase.rpc('program_share_token', { p_program: program.id });
    if (error || !data) { window.alert('Link konnte nicht erstellt werden.'); return; }
    const link = `${window.location.origin}/w/${data}`;
    try {
      if (navigator.share) await navigator.share({ title: program.name, text: `${program.name} – hier ist das Warm-up:`, url: link });
      else { await navigator.clipboard.writeText(link); setCopied(true); window.setTimeout(() => setCopied(false), 2000); }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') window.prompt('Link kopieren:', link);
    }
  }
  async function del() {
    if (!program || !window.confirm(`Programm «${program.name}» löschen? Zuweisungen dazu werden auch gelöscht.`)) return;
    await supabase.from('programs').delete().eq('id', program.id);
    nav('/programme');
  }

  if (!program) return <Loading />;
  const materials = Array.from(new Set(items.map((i) => i.videos?.material).filter((x) => x && x !== 'Ohne Material')));

  return (
    <>
      <header className="page-head">
        <div className="stack" style={{ gap: 6 }}>
          <Link to="/programme" className="small">‹ Programme</Link>
          <input key={program.name} className="page-title" defaultValue={program.name} aria-label="Programmname"
            onBlur={(e) => rename(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
            style={{ background: 'transparent', border: 0, padding: 0, color: 'var(--text)', width: '100%', minWidth: 0 }} />
          <span className="sub">{items.length} Übungen{total ? ` · ${fmtMinutes(total)}` : ''}{materials.length ? ` · ${materials.join(', ')}` : ''}{saved ? ' · Gespeichert ✓' : ''}</span>
        </div>
        <div className="row wrap">
          <button className="btn btn-danger" onClick={del}>Löschen</button>
          <button className="btn btn-secondary" onClick={share}>{copied ? 'Link kopiert ✓' : 'Link teilen'}</button>
          <Link className="btn btn-primary" to={`/zuweisen?program=${program.id}`}>Zuweisen</Link>
        </div>
      </header>

      <div className="cols">
        <section className="col-main" aria-label="Ablauf">
          {items.length === 0 ? <div className="card empty">Füge rechts Übungen aus der Bibliothek hinzu.</div> : (
            <ol className="list" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
              {items.map((it, k) => it.videos ? (
                <li key={it.id} className="list-row" style={{ paddingLeft: 10 }}>
                  <div className="stack" style={{ gap: 0 }}>
                    <button className="icon-btn" style={{ height: 26 }} aria-label="Nach oben" disabled={k === 0} onClick={() => move(k, -1)}><Icon name="up" size={16} /></button>
                    <button className="icon-btn" style={{ height: 26 }} aria-label="Nach unten" disabled={k === items.length - 1} onClick={() => move(k, 1)}><Icon name="down" size={16} /></button>
                  </div>
                  <button style={{ border: 0, background: 'transparent', padding: 0 }} aria-label={`${it.videos.title} abspielen`} onClick={() => setOpen(it.videos!)}>
                    <Thumb video={it.videos} small />
                  </button>
                  <div className="grow">
                    <div className="title">{it.videos.title}</div>
                    <div className="meta">{it.videos.category} · {fmtDuration(it.videos.duration_sec)}</div>
                  </div>
                  <input className="input" style={{ width: 150, height: 36, textAlign: 'right', fontSize: 14 }} aria-label="Wiederholungen oder Zeit"
                    defaultValue={it.reps} placeholder="z.B. 3 × 10" onBlur={(e) => setReps(it, e.target.value)} />
                  <button className="icon-btn" aria-label="Übung entfernen" onClick={() => remove(it)}><Icon name="minus" size={22} /></button>
                </li>
              ) : null)}
            </ol>
          )}
        </section>

        <aside className="col-side stack" aria-label="Aus der Bibliothek">
          <h2 style={{ fontSize: 20 }}>Hinzufügen</h2>
          <label className="search" style={{ width: '100%' }}><Icon name="search" size={16} />
            <span className="sr-only">Bibliothek durchsuchen</span>
            <input type="search" placeholder="Suchen" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          {videos.length === 0 ? <div className="card empty">Lade zuerst Videos in die <Link to="/bibliothek">Bibliothek</Link>.</div> : (
            <div className="list">
              {library.map((v) => (
                <div key={v.id} className="list-row" style={{ minHeight: 52, padding: '4px 6px 4px 16px' }}>
                  <span style={{ width: 10, height: 10, borderRadius: 999, background: categoryVars(v.category).color, flexShrink: 0 }} />
                  <div className="grow">
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{v.title}</div>
                    <div className="meta" style={{ fontSize: 12 }}>{v.category} · {fmtDuration(v.duration_sec)}</div>
                  </div>
                  <button className="icon-btn ink" aria-label={`${v.title} hinzufügen`} onClick={() => add(v)}><Icon name="plus" size={22} /></button>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
      {open ? <VideoPlayer video={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
