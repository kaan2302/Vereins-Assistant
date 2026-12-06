export const CATEGORIES = ['Aktivierung', 'Mobilität', 'Kraft', 'Speed', 'Prävention', 'Regeneration'] as const;
export type Category = (typeof CATEGORIES)[number];
export const MATERIALS = ['Ohne Material', 'Ball', 'Hütchen', 'Band', 'Partner', 'Stangen'];
export const INTENSITIES = ['Leicht', 'Mittel', 'Hoch'] as const;

export interface Team { id: string; club_name: string; team_name: string; invite_code: string }
export interface Member {
  id: string; team_id: string; user_id: string; role: 'trainer' | 'player';
  display_name: string; position: string | null;
}
export interface Membership extends Member { teams: Team }
export interface Video {
  id: string; team_id: string; title: string; category: Category; duration_sec: number | null;
  material: string; intensity: string; coaching_points: string | null; storage_path: string; created_at: string;
  reps?: string;
}
export interface Program { id: string; team_id: string; name: string; created_at: string }
export interface ProgramItem { id: string; program_id: string; video_id: string; position: number; reps: string; videos?: Video }
export interface Group { id: string; team_id: string; name: string; group_members?: { member_id: string }[] }
export interface Assignment {
  id: string; team_id: string; program_id: string; target: 'team' | 'group' | 'players';
  group_id: string | null; member_ids: string[]; weekdays: number[]; start_date: string; end_date: string | null;
  place: 'field' | 'home'; remind: boolean; created_at: string;
}
export interface Completion { id: string; assignment_id: string; member_id: string; day: string; program_item_id: string }

export const WEEKDAYS = [
  { iso: 1, short: 'Mo', long: 'Montag' }, { iso: 2, short: 'Di', long: 'Dienstag' },
  { iso: 3, short: 'Mi', long: 'Mittwoch' }, { iso: 4, short: 'Do', long: 'Donnerstag' },
  { iso: 5, short: 'Fr', long: 'Freitag' }, { iso: 6, short: 'Sa', long: 'Samstag' },
  { iso: 7, short: 'So', long: 'Sonntag' }
];

export function categoryVars(c: string): { background: string; color: string } {
  const i = Math.max(0, CATEGORIES.indexOf(c as Category));
  return { background: `var(--cat${i}-bg)`, color: `var(--cat${i}-fg)` };
}

export function fmtDuration(sec: number | null | undefined): string {
  if (!sec || sec <= 0) return '–';
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function fmtMinutes(sec: number): string {
  return `${Math.max(1, Math.round(sec / 60))} Min`;
}
