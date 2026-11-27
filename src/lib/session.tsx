import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Membership } from './types';

interface Ctx {
  session: Session | null;
  loading: boolean;
  memberships: Membership[];
  current: Membership | null;
  recovery: boolean;
  finishRecovery: () => void;
  selectTeam: (teamId: string) => void;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<Ctx | null>(null);
const KEY = 'va.team';

function readKey(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}
function writeKey(v: string) {
  try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [teamId, setTeamId] = useState<string | null>(readKey());
  const [recovery, setRecovery] = useState(false);

  const load = useCallback(async (s: Session | null) => {
    if (!s) { setMemberships([]); setLoading(false); return; }
    const { data } = await supabase
      .from('members')
      .select('*, teams(*)')
      .eq('user_id', s.user.id)
      .order('created_at');
    setMemberships((data as Membership[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); load(data.session); });
    const { data: sub } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === 'PASSWORD_RECOVERY') setRecovery(true);
      setSession(s); load(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  const current = memberships.find((m) => m.team_id === teamId) ?? memberships[0] ?? null;

  const value: Ctx = {
    session, loading, memberships, current, recovery,
    finishRecovery: () => setRecovery(false),
    selectTeam: (id) => { setTeamId(id); writeKey(id); },
    refresh: () => load(session),
    signOut: async () => { await supabase.auth.signOut(); setMemberships([]); }
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Ctx {
  const c = useContext(SessionContext);
  if (!c) throw new Error('SessionProvider fehlt');
  return c;
}

/** Aktuelle Mitgliedschaft – nur innerhalb geschützter Seiten verwenden. */
export function useMembership(): Membership {
  const { current } = useSession();
  if (!current) throw new Error('Keine Mitgliedschaft');
  return current;
}

export function useTheme(): [string, () => void] {
  const [theme, setTheme] = useState<string>(() => {
    try { return localStorage.getItem('va.theme') || 'dark'; } catch { return 'dark'; }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('va.theme', theme); } catch { /* ignore */ }
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))];
}
