import { supabase } from './supabase';
import { LIBRARY, type LibraryExercise } from './library-data';
import type { Video } from './types';

export { LIBRARY };
export type { LibraryExercise };

export const LIB_PREFIX = 'lib:';

export interface Template {
  id: string; name: string; description: string; note?: string;
  items: { id: string; reps: string }[];
}

export const TEMPLATES: Template[] = [
  {
    id: 'warm-up', name: 'Standard-Warm-up', description: 'Vor jedem Training · ca. 15 Min',
    items: [
      { id: 'knieheben', reps: '2 × 20 Sek.' }, { id: 'anfersen', reps: '2 × 20 Sek.' },
      { id: 'beinpendel', reps: '10 je Bein' }, { id: 'ausfallschritte', reps: '10 je Bein' },
      { id: 'hueftbeuger-dehnung', reps: '20 Sek. je Seite' }, { id: 'pogo-spruenge', reps: '2 × 15' },
      { id: 'skippings', reps: '2 × 15 m' }, { id: 'sprungkniebeuge', reps: '1 × 5' },
      { id: 'steigerungslauf', reps: '3 × 30 m' }
    ]
  },
  {
    id: 'praevention', name: 'Verletzungsprävention', description: '2× pro Woche · ca. 15 Min',
    items: [
      { id: 'nordic-hamstrings', reps: '3 × 5' }, { id: 'unterarmstuetz', reps: '3 × 30 Sek.' },
      { id: 'einbeinstand', reps: '2 × 30 Sek. je Bein' }, { id: 'einbeiniges-kreuzheben', reps: '2 × 8 je Bein' },
      { id: 'einbeiniges-hueftheben', reps: '2 × 10 je Bein' }, { id: 'wadenheben', reps: '3 × 15' }
    ]
  },
  {
    id: 'kraft', name: 'Kraft-Basics', description: 'Ohne Geräte · ca. 20 Min',
    items: [
      { id: 'kniebeuge', reps: '3 × 10' }, { id: 'split-squat', reps: '3 × 8 je Bein' },
      { id: 'kreuzheben', reps: '3 × 10' }, { id: 'hueftheben', reps: '3 × 12' },
      { id: 'liegestuetz', reps: '3 × 10' }, { id: 'wadenheben', reps: '3 × 15' }
    ]
  },
  {
    id: 'speed', name: 'Speed & Explosivität', description: 'Ausgeruht machen · ca. 15 Min',
    items: [
      { id: 'skippings', reps: '3 × 15 m' }, { id: 'pogo-spruenge', reps: '3 × 20' },
      { id: 'sprungkniebeuge', reps: '3 × 6' }, { id: 'wechselsprung', reps: '3 × 8' },
      { id: 'steigerungslauf', reps: '4 × 30 m' }
    ]
  },
  {
    id: 'regeneration', name: 'Regeneration nach dem Spiel', description: 'Am Tag nach dem Spiel · ca. 12 Min',
    items: [
      { id: 'raupe', reps: '1 × 5' }, { id: 'tiefe-hocke', reps: '2 × 30 Sek.' },
      { id: 'hueftbeuger-dehnung', reps: '30 Sek. je Seite' }, { id: 'quad-dehnung', reps: '30 Sek. je Bein' },
      { id: 'hamstring-dehnung', reps: '2 × 30 Sek.' }, { id: 'waden-dehnung', reps: '30 Sek. je Bein' }
    ]
  },
  {
    id: 'comeback', name: 'Comeback nach Verletzung – Stufe 1', description: 'Sanfter Wiedereinstieg · ca. 15 Min',
    note: 'Nur nach Freigabe durch Arzt oder Physio verwenden.',
    items: [
      { id: 'hueftheben', reps: '2 × 12' }, { id: 'einbeiniges-hueftheben', reps: '2 × 8 je Bein' },
      { id: 'wadenheben', reps: '2 × 12' }, { id: 'einbeinstand', reps: '3 × 20 Sek. je Bein' },
      { id: 'unterarmstuetz', reps: '3 × 20 Sek.' }, { id: 'split-squat', reps: '2 × 6 je Bein' }
    ]
  }
];

export function libById(id: string): LibraryExercise | undefined {
  return LIBRARY.find((e) => e.id === id);
}

export function isLibVideo(path: string): boolean {
  return path.startsWith(LIB_PREFIX);
}

export function libFileUrl(path: string): string {
  return `/library/${path.slice(LIB_PREFIX.length)}`;
}

export function posterUrl(path: string): string | null {
  return isLibVideo(path) ? libFileUrl(path).replace(/\.mp4$/, '.jpg') : null;
}

/** Vorschau-Objekt für den Player, ohne es in der Datenbank zu speichern. */
export function previewVideo(e: LibraryExercise): Video {
  return {
    id: `lib-${e.id}`, team_id: '', title: e.title, category: e.category as Video['category'], duration_sec: e.durationSec,
    material: e.material, intensity: e.intensity, coaching_points: e.points, storage_path: `${LIB_PREFIX}${e.id}.mp4`, created_at: ''
  };
}

/** Übungen aus dem Startpaket in die Team-Bibliothek übernehmen (bereits vorhandene werden wiederverwendet). */
export async function ensureLibraryVideos(teamId: string, ids: string[]): Promise<Record<string, string>> {
  const paths = ids.map((id) => `${LIB_PREFIX}${id}.mp4`);
  const { data: existing } = await supabase.from('videos').select('id, storage_path').eq('team_id', teamId).in('storage_path', paths);
  const map: Record<string, string> = {};
  for (const v of existing ?? []) map[v.storage_path.slice(LIB_PREFIX.length).replace(/\.mp4$/, '')] = v.id;
  const missing = ids.filter((id, i) => !map[id] && ids.indexOf(id) === i);
  if (missing.length) {
    const rows = missing.map((id) => {
      const e = libById(id)!;
      return {
        team_id: teamId, title: e.title, category: e.category, material: e.material, intensity: e.intensity,
        coaching_points: e.points, duration_sec: e.durationSec, storage_path: `${LIB_PREFIX}${id}.mp4`
      };
    });
    const { data, error } = await supabase.from('videos').insert(rows).select('id, storage_path');
    if (error) throw error;
    for (const v of data ?? []) map[v.storage_path.slice(LIB_PREFIX.length).replace(/\.mp4$/, '')] = v.id;
  }
  return map;
}

export async function adoptTemplate(teamId: string, t: Template): Promise<string> {
  const map = await ensureLibraryVideos(teamId, t.items.map((i) => i.id));
  const { data: prog, error } = await supabase.from('programs').insert({ team_id: teamId, name: t.name }).select().single();
  if (error) throw error;
  const rows = t.items.map((i, k) => ({ program_id: prog.id, video_id: map[i.id], position: k, reps: i.reps }));
  const res = await supabase.from('program_items').insert(rows);
  if (res.error) throw res.error;
  return prog.id as string;
}
