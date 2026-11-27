import { useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { categoryVars, fmtDuration, type Video } from '../lib/types';
import { isLibVideo, libFileUrl, posterUrl } from '../lib/library';

type IconName = 'search' | 'play' | 'plus' | 'minus' | 'check' | 'up' | 'down' | 'close' | 'upload'
  | 'today' | 'library' | 'list' | 'send' | 'people' | 'user' | 'sun' | 'moon' | 'copy' | 'trash' | 'chev';

const paths: Record<IconName, ReactNode> = {
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  play: <path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />,
  plus: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  minus: <><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></>,
  check: <path d="M5 12l5 5L19 7" />,
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  upload: <path d="M12 16V4M6 10l6-6 6 6M4 20h16" />,
  today: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  library: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M10 9.5v5l4.5-2.5z" /></>,
  list: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8 9h8M8 13h8M8 17h5" /></>,
  send: <path d="M4 12l16-8-6 16-2.5-6.5z" />,
  people: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.3-5 6.5-5s5.7 1.5 6.5 5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.2 2.2 3.5 5" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  chev: <path d="M9 6l6 6-6 6" />
};

export function Icon({ name, size = 20, stroke = 2 }: { name: IconName; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
  );
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="overlay" onClick={onClose}>
      <div className={`dialog${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="row spread">
          <h2 style={{ fontSize: 20 }}>{title}</h2>
          <button className="icon-btn" aria-label="Schliessen" onClick={onClose}><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Thumb({ video, small }: { video: Pick<Video, 'category' | 'duration_sec'> & { storage_path?: string }; small?: boolean }) {
  const v = categoryVars(video.category);
  const poster = video.storage_path ? posterUrl(video.storage_path) : null;
  const bg = poster ? { backgroundImage: `url(${poster})`, backgroundSize: 'cover', backgroundPosition: 'center', color: v.color } : { background: v.background, color: v.color };
  if (small) {
    return <div className="mini-thumb" style={bg}>{poster ? null : <Icon name="play" size={12} />}</div>;
  }
  return (
    <div className="thumb" style={bg}>
      <div className="play" style={{ color: '#fff' }}><Icon name="play" size={18} /></div>
      <span className="dur">{fmtDuration(video.duration_sec)}</span>
    </div>
  );
}

/** Spielt ein Video aus dem privaten Speicher über eine zeitlich begrenzte URL ab. */
export function VideoPlayer({ video, reps, onClose, footer }: { video: Video; reps?: string; onClose: () => void; footer?: ReactNode }) {
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (isLibVideo(video.storage_path)) { setUrl(libFileUrl(video.storage_path)); return; }
    supabase.storage.from('videos').createSignedUrl(video.storage_path, 60 * 60).then(({ data, error }) => {
      if (error) setErr('Video konnte nicht geladen werden.');
      else setUrl(data.signedUrl);
    });
  }, [video.storage_path]);
  const cat = categoryVars(video.category);
  return (
    <Dialog title={video.title} onClose={onClose} wide>
      {url ? <video src={url} controls autoPlay playsInline loop={isLibVideo(video.storage_path)} muted={isLibVideo(video.storage_path)} /> : <div className="thumb" style={{ height: 260, ...cat }}>{err ?? 'Lädt …'}</div>}
      <div className="row wrap" style={{ gap: 8 }}>
        <span className="pill" style={cat}>{video.category}</span>
        <span className="pill">{video.material}</span>
        <span className="pill">Intensität: {video.intensity}</span>
        {reps ? <span className="pill ink">{reps}</span> : null}
      </div>
      {video.coaching_points ? <p style={{ margin: 0, whiteSpace: 'pre-line', color: 'var(--text2)' }}>{video.coaching_points}</p> : null}
      {footer}
    </Dialog>
  );
}

export function Ring({ done, total }: { done: number; total: number }) {
  const r = 23, c = 2 * Math.PI * r, len = total ? (c * done) / total : 0;
  return (
    <div className="ring-wrap">
      <svg width="56" height="56" viewBox="0 0 56 56" role="img" aria-label={`${done} von ${total} erledigt`}>
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--line)" strokeWidth="7" />
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--ink)" strokeWidth="7" strokeLinecap="round"
          strokeDasharray={`${len} ${c}`} transform="rotate(-90 28 28)" />
      </svg>
      <span>{done}/{total}</span>
    </div>
  );
}

export function Loading() {
  return <div className="empty">Lädt …</div>;
}
