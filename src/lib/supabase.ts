import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isConfigured = Boolean(url && key);

export const supabase = createClient(url || 'http://localhost:54321', key || 'missing-key', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

export function errorText(e: unknown): string {
  if (!e) return 'Unbekannter Fehler';
  if (typeof e === 'string') return e;
  const msg = (e as { message?: string }).message ?? String(e);
  if (msg.includes('invalid code')) return 'Dieser Code ist ungültig.';
  if (msg.includes('Payload too large') || msg.includes('exceeded')) return 'Die Datei ist zu gross (max. 50 MB).';
  if (msg.includes('Token has expired') || msg.includes('invalid')) return 'Der Code ist falsch oder abgelaufen.';
  return msg;
}
