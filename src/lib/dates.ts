import type { Assignment, Group } from './types';

export function isoDate(d: Date): string {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isoWeekday(d: Date): number {
  const w = d.getDay();
  return w === 0 ? 7 : w;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function fmtLongDate(d: Date): string {
  return d.toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function fmtShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('de-CH', { day: 'numeric', month: 'numeric' });
}

/** Läuft die Zuweisung an diesem Tag? */
export function occursOn(a: Assignment, d: Date): boolean {
  const day = isoDate(d);
  if (day < a.start_date) return false;
  if (a.end_date && day > a.end_date) return false;
  return a.weekdays.includes(isoWeekday(d));
}

/** Letzter Termin der Zuweisung bis und mit heute (max. 14 Tage zurück). */
export function lastOccurrence(a: Assignment, today = new Date()): Date | null {
  for (let i = 0; i < 14; i++) {
    const d = addDays(today, -i);
    if (occursOn(a, d)) return d;
  }
  return null;
}

/** Welche Mitglieder betrifft die Zuweisung? */
export function targetMemberIds(a: Assignment, allPlayerIds: string[], groups: Group[]): string[] {
  if (a.target === 'team') return allPlayerIds;
  if (a.target === 'group') {
    const g = groups.find((x) => x.id === a.group_id);
    return (g?.group_members ?? []).map((m) => m.member_id);
  }
  return a.member_ids;
}
